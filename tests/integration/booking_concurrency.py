"""Local-only acceptance races using separate PostgreSQL backend sessions."""
import json
import os
import sys
import threading
import time
import uuid
from urllib.parse import urlparse

import psycopg

dsn = os.environ.get("LOCALFIX_TEST_DB_URL", "")
target = urlparse(dsn)
if target.hostname not in ("127.0.0.1", "localhost") or target.port != 54322 or target.path != "/postgres":
    raise SystemExit("Concurrency tests require the isolated local database on port 54322.")


def connection():
    return psycopg.connect(dsn, autocommit=True, connect_timeout=10)


def new_id():
    return uuid.uuid4()


def fixture():
    customer, provider_a, provider_b, admin = [new_id() for _ in range(4)]
    pa, pb, address, request, qa, qb = [new_id() for _ in range(6)]
    with connection() as db, db.transaction():
        for ident, role in [(customer, "customer"), (provider_a, "provider"), (provider_b, "provider"), (admin, "admin")]:
            db.execute("insert into auth.users(id,email,email_confirmed_at) values (%s,%s,now())", (ident, f"synthetic-{ident}@example.test"))
            db.execute("insert into public.profiles(id,role,display_name) values (%s,%s,'Synthetic race actor')", (ident, role))
        db.execute("insert into public.provider_profiles(id,user_id,verification_status,active) values (%s,%s,'approved',true),(%s,%s,'approved',true)", (pa, provider_a, pb, provider_b))
        for provider in [pa, pb]:
            db.execute("insert into public.provider_services(provider_id,service_id,indicative_price_minor) values (%s,'00000000-0000-4000-8000-000000000011',50000)", (provider,))
            db.execute("insert into public.provider_areas(provider_id,pincode,locality) values (%s,'411001','Synthetic area')", (provider,))
        db.execute("insert into public.addresses(id,customer_id,address_line,locality,pincode) values (%s,%s,'Synthetic private location','Synthetic area','411001')", (address, customer))
        db.execute("insert into public.service_requests(id,customer_id,service_id,address_id,locality_snapshot,description,preferred_start,preferred_end) values (%s,%s,'00000000-0000-4000-8000-000000000011',%s,'Synthetic area','Synthetic concurrent request',now()+interval '4 days',now()+interval '5 days')", (request, customer, address))
        for provider, quote, price in [(pa, qa, 50000), (pb, qb, 60000)]:
            db.execute("insert into public.request_invites(request_id,provider_id) values (%s,%s)", (request, provider))
            db.execute("insert into public.quotations(id,request_id,provider_id,version,status,total_minor,expires_at,proposed_start,proposed_end,work_scope,exclusions,duration_minutes,request_revision) values (%s,%s,%s,1,'submitted',%s,now()+interval '1 day',now()+interval '4 days',now()+interval '5 days','Synthetic scope','Synthetic exclusions',60,0)", (quote, request, provider, price))
            db.execute("insert into public.quotation_items(quotation_id,label,quantity,unit_minor) values (%s,'Synthetic labour',1,%s)", (quote, price))
    return {"customer": customer, "provider": provider_a, "admin": admin, "pa": pa, "request": request, "qa": qa, "qb": qb}


def race(f, first, second, block_provider=False):
    ready = threading.Barrier(3, timeout=15)
    pids = [None, None]
    results = [None, None]

    def worker(index, action):
        try:
            with connection() as db, db.transaction():
                db.execute("set local role authenticated")
                db.execute("set local statement_timeout='20s'")
                db.execute("select set_config('request.jwt.claim.sub',%s,true)", (str(action[0]),))
                pids[index] = db.execute("select pg_backend_pid()").fetchone()[0]
                ready.wait()
                row = db.execute(action[1], action[2]).fetchone()
                results[index] = ("ok", row[0] if row else None)
        except Exception as exc:
            results[index] = ("error", getattr(exc, "sqlstate", None) or type(exc).__name__)

    with connection() as blocker:
        blocker.execute("begin")
        if block_provider:
            blocker.execute("select id from public.provider_profiles where id=%s for update", (f["pa"],))
        else:
            blocker.execute("select id from public.service_requests where id=%s for update", (f["request"],))
        threads = [threading.Thread(target=worker, args=(0, first), daemon=True), threading.Thread(target=worker, args=(1, second), daemon=True)]
        for thread in threads:
            thread.start()
        try:
            ready.wait()
            if not pids[0] or not pids[1] or pids[0] == pids[1]:
                raise AssertionError("race did not use two distinct database sessions")
            deadline = time.monotonic() + 10
            waiting = 0
            while time.monotonic() < deadline:
                waiting = blocker.execute("select count(*) from pg_stat_activity where pid=any(%s) and wait_event_type='Lock'", (pids,)).fetchone()[0]
                if waiting == 2:
                    break
                time.sleep(0.05)
            if waiting != 2:
                raise AssertionError("both sessions did not overlap while waiting for locks")
        finally:
            blocker.execute("commit")
            for thread in threads:
                thread.join(timeout=25)
        if any(thread.is_alive() for thread in threads) or any(result is None for result in results):
            raise AssertionError("race did not finish")
        if any(result[1] in ("40P01", "57014") for result in results):
            raise AssertionError("deadlock or statement timeout")
    return results


def accept(f, quote, key):
    return (f["customer"], "select public.accept_customer_quote(%s,%s,1,0)", (key, quote))


def snapshot(f):
    with connection() as db:
        return db.execute("select r.status,(select count(*) from public.bookings b where b.request_id=r.id),(select count(*) from public.quotations q where q.request_id=r.id and q.status='accepted') from public.service_requests r where r.id=%s", (f["request"],)).fetchone()


def run():
    f = fixture(); key = new_id(); outcome = race(f, accept(f, f["qa"], key), accept(f, f["qa"], key))
    assert all(x[0] == "ok" for x in outcome) and outcome[0][1] == outcome[1][1] and snapshot(f) == ("booked", 1, 1)
    print("PASS: same quote, same key returns one booking in two concurrent sessions")
    f = fixture(); outcome = race(f, accept(f, f["qa"], new_id()), accept(f, f["qa"], new_id()))
    assert sum(x[0] == "ok" for x in outcome) == 1 and snapshot(f) == ("booked", 1, 1)
    print("PASS: same quote, different keys creates one booking")
    f = fixture(); outcome = race(f, accept(f, f["qa"], new_id()), accept(f, f["qb"], new_id()))
    assert sum(x[0] == "ok" for x in outcome) == 1 and snapshot(f) == ("booked", 1, 1)
    print("PASS: competing quote acceptances create one booking")
    f = fixture(); key = new_id(); outcome = race(f, accept(f, f["qa"], key), accept(f, f["qb"], key))
    assert sum(x[0] == "ok" for x in outcome) == 1 and any(x == ("error", "23505") for x in outcome) and snapshot(f) == ("booked", 1, 1)
    print("PASS: concurrent conflicting reuse of one key is rejected")
    f = fixture(); cancel = (f["customer"], "select public.update_customer_request(%s,0,'cancel',null,null,null,null)", (f["request"],)); outcome = race(f, accept(f, f["qa"], new_id()), cancel)
    state = snapshot(f); assert sum(x[0] == "ok" for x in outcome) == 1 and state in (("booked", 1, 1), ("cancelled", 0, 0))
    print("PASS: acceptance and cancellation serialize")
    f = fixture(); revise = (f["provider"], "select public.submit_provider_quote(%s,%s,0,%s,%s::jsonb,'Synthetic revision',60,'',now()+interval '4 days',now()+interval '5 days',now()+interval '1 day')", (new_id(), f["request"], f["qa"], json.dumps([{"label":"Synthetic labour","quantity":1,"unitMinor":51000}]))); outcome = race(f, accept(f, f["qa"], new_id()), revise)
    state = snapshot(f); assert sum(x[0] == "ok" for x in outcome) == 1 and state in (("booked", 1, 1), ("open", 0, 0))
    print("PASS: acceptance and quotation revision serialize")
    f = fixture(); withdraw = (f["provider"], "select public.withdraw_provider_quote(%s,1)", (f["qa"],)); outcome = race(f, accept(f, f["qa"], new_id()), withdraw)
    state = snapshot(f); assert sum(x[0] == "ok" for x in outcome) == 1 and state in (("booked", 1, 1), ("open", 0, 0))
    print("PASS: acceptance and withdrawal serialize")
    f = fixture(); suspend = (f["admin"], "select public.review_provider(%s,'approved','suspended','Synthetic race')", (f["pa"],)); outcome = race(f, accept(f, f["qa"], new_id()), suspend, block_provider=True)
    state = snapshot(f); assert outcome[1][0] == "ok" and state in (("booked", 1, 1), ("open", 0, 0)) and ((outcome[0][0] == "ok") == (state[0] == "booked"))
    print("PASS: acceptance and provider suspension serialize")


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:
        print(f"FAIL: concurrency test failed ({getattr(exc, 'sqlstate', None) or type(exc).__name__})", file=sys.stderr)
        raise SystemExit(1)
