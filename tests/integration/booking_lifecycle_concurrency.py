"""Real concurrent lifecycle mutations on the isolated local stack."""
from booking_concurrency import connection, fixture, new_id, race

def booking():
    f=fixture()
    with connection() as db, db.transaction():
        db.execute("set local role authenticated")
        db.execute("select set_config('request.jwt.claim.sub',%s,true)",(str(f['customer']),))
        f['booking']=db.execute('select public.accept_customer_quote(%s,%s,1,0)',(new_id(),f['qa'])).fetchone()[0]
    return f

def action(f,actor,revision,name,reason=None,key=None):
    return (f[actor], 'select public.transition_booking(%s,%s,%s,%s,%s)', (key or new_id(),f['booking'],revision,name,reason))

def single(f,actor,revision,name,reason=None):
    a=action(f,actor,revision,name,reason)
    with connection() as db, db.transaction():
        db.execute('set local role authenticated')
        db.execute("select set_config('request.jwt.claim.sub',%s,true)",(str(a[0]),))
        db.execute(a[1],a[2])

def state(f):
    with connection() as db:
        return db.execute("select status,revision,(select count(*) from public.booking_status_history where booking_id=b.id),(select count(*) from public.audit_logs where entity_id=b.id and action='booking.transition') from public.bookings b where id=%s",(f['booking'],)).fetchone()

def run():
    f=booking(); result=race(f,action(f,'provider',0,'confirm'),action(f,'customer',0,'cancel','Synthetic cancellation'))
    assert sum(x[0]=='ok' for x in result)==1 and state(f) in [('confirmed',1,2,1),('cancelled',1,2,1)]
    print('PASS: confirmation versus cancellation')
    f=booking();result=race(f,action(f,'provider',0,'confirm'),action(f,'provider',0,'decline','Synthetic decline'))
    assert sum(x[0]=='ok' for x in result)==1 and state(f) in [('confirmed',1,2,1),('declined',1,2,1)]
    print('PASS: confirmation versus decline')
    f=booking();key=new_id();result=race(f,action(f,'provider',0,'confirm',key=key),action(f,'provider',0,'confirm',key=key))
    assert all(x[0]=='ok' for x in result) and result[0][1]==result[1][1] and state(f)==('confirmed',1,2,1)
    print('PASS: concurrent same-key retry creates one transition')
    f=booking();single(f,'provider',0,'confirm');result=race(f,action(f,'provider',1,'start'),action(f,'customer',1,'cancel','Synthetic cancellation'))
    assert sum(x[0]=='ok' for x in result)==1 and state(f) in [('in_progress',2,3,2),('cancelled',2,3,2)]
    print('PASS: start versus cancellation')
    f=booking();single(f,'provider',0,'confirm');single(f,'provider',1,'start');single(f,'provider',2,'work_done');result=race(f,action(f,'customer',3,'complete'),action(f,'customer',3,'complete'))
    assert sum(x[0]=='ok' for x in result)==1 and state(f)==('completed',4,5,4)
    print('PASS: concurrent completion')
    f=booking();suspend=(f['admin'],"select public.review_provider(%s,'approved','suspended','Synthetic race')",(f['pa'],));result=race(f,action(f,'provider',0,'confirm'),suspend,block_provider=True)
    assert result[1][0]=='ok' and state(f) in [('pending_confirmation',0,1,0),('confirmed',1,2,1)] and ((result[0][0]=='ok')==(state(f)[0]=='confirmed'))
    print('PASS: confirmation versus provider suspension')

if __name__=='__main__':
    run()
