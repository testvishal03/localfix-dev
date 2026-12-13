"""Local-only concurrent administrator decisions for a city correction."""
from booking_concurrency import connection, fixture, new_id, race

def run():
    f=fixture()
    admin2=new_id()
    with connection() as db,db.transaction():
        db.execute("insert into auth.users(id,email,email_confirmed_at) values (%s,%s,now())",(admin2,f"synthetic-city-admin-{admin2}@example.test"))
        db.execute("insert into public.profiles(id,role,display_name) values (%s,'admin','Synthetic city admin')",(admin2,))
        db.execute('set local role authenticated')
        db.execute("select set_config('request.jwt.claim.sub',%s,true)",(str(f['provider']),))
        change=db.execute("select public.submit_city_change('411001','Synthetic area','Pune')").fetchone()[0]
    first=(f['admin'],"select public.review_city_change(%s,'approved','Synthetic approval')",(change,))
    second=(admin2,"select public.review_city_change(%s,'rejected','Synthetic rejection')",(change,))
    result=race(f,first,second,block_provider=True)
    assert sum(x[0]=='ok' for x in result)==1 and sum(x[0]=='error' for x in result)==1
    with connection() as db:
        row=db.execute("select c.status,a.city,(select count(*) from public.audit_logs l where l.entity_id=c.provider_id and l.action in ('provider.city_change_approved','provider.city_change_rejected')) from public.provider_city_changes c join public.provider_areas a on a.provider_id=c.provider_id and a.pincode=c.pincode and a.locality=c.locality where c.id=%s",(change,)).fetchone()
        assert row in [('approved','Pune',1),('rejected',None,1)]
    print('PASS: conflicting city decisions serialize in separate PostgreSQL sessions')
if __name__=='__main__':
    run()
