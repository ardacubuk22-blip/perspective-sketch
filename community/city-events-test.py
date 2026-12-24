"""Events UI against mocked RPC; SQL authorization separately verified on ephemeral PostgreSQL."""
import os,shutil,datetime
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8765/community/?from=surface#events'
E='12345678-1234-1234-1234-123456789abc'
H='12345678-1234-1234-1234-123456789abd'
W='12345678-1234-1234-1234-123456789abe'
now=datetime.datetime.now(datetime.timezone.utc)
live={'id':E,'title':'Ink opening','handle':'guest_artist','starts_at':(now-datetime.timedelta(minutes=5)).isoformat(),'ends_at':(now+datetime.timedelta(minutes=55)).isoformat(),'state':'approved','phase':'live','mine':False,'work_count':1,'available':True,'checked_in':False,'works':[]}
host={**live,'id':H,'title':'My opening','handle':'test_artist','mine':True,'qualified':True,'attendance':1}
work={'id':W,'title':'Street study','jpeg':'/9j/'+'A'*100}
with sync_playwright() as p:
    args={'args':['--no-sandbox']}
    chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    if chrome: args['executable_path']=chrome
    browser=p.chromium.launch(**args)
    pg=browser.new_page(viewport={'width':393,'height':851},has_touch=True)
    pg.set_default_timeout(15000)
    calls=[]; submissions=[]; errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    def mock(route):
        req=route.request
        headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'}
        if req.method=='OPTIONS': route.fulfill(status=204,headers=headers); return
        d=req.post_data_json or {};op=d.get('op','login');payload=d.get('data',{});calls.append(op)
        if op=='login': val={'access_token':'mock','user':{'email_confirmed_at':'yes','is_anonymous':False}}
        elif op=='self': val={'handle':'test_artist','reviewer':False}
        elif op=='list': val=[live]
        elif op=='detail': val=host if payload['id']==H else live
        elif op=='visit': val={**live,'checked_in':True,'works':[work]}
        elif op=='mine': val=[host]
        elif op=='claim': val={'qualified':True,'event_id':H}
        elif op=='works': val=[work]
        elif op=='create': submissions.append(payload);val={**host,'state':'pending'}
        else: val=True
        route.fulfill(json=val,headers=headers)
    pg.route('https://*.supabase.co/**',mock)
    def login():
        pg.fill('[name=email]','artist@example.invalid');pg.fill('[name=password]','example-only!')
        pg.locator('form input[type=checkbox]').check();pg.get_by_role('button',name='Sign in').click()
    pg.goto(URL,wait_until='domcontentloaded');login()
    pg.get_by_role('heading',name='Ink opening').wait_for();pg.get_by_role('button',name='Open event').click()
    pg.get_by_role('button',name='Check in and view works').wait_for();assert 'visit' not in calls
    pg.get_by_role('button',name='Check in and view works').click();pg.get_by_text('Your check-in is confirmed.').wait_for()
    assert calls.count('visit')==1
    pg.get_by_role('button',name='Invitation link').click();pg.get_by_role('textbox',name='Invitation link').wait_for()
    url=pg.get_by_role('textbox',name='Invitation link').input_value();assert E in url
    pg.get_by_role('button',name='My events',exact=True).click();pg.get_by_role('heading',name='My opening').wait_for()
    pg.get_by_role('button',name='Open event').click();pg.get_by_role('button',name='Claim City mission').click()
    pg.get_by_text('First live exhibition complete · +50 XP',exact=False).wait_for()
    pg.get_by_role('button',name='Claim City mission').click();pg.get_by_text('This City mission is already complete.').wait_for()
    assert pg.evaluate("JSON.parse(localStorage.getItem('ps-city-expedition-v1')).events.hosted")==[H]
    pg.get_by_role('button',name='Schedule exhibition').click();pg.get_by_role('heading',name='Schedule an opening').wait_for()
    pg.fill('[name=title]','New opening');pg.fill('[name=start]',(datetime.datetime.now()+datetime.timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M'))
    pg.get_by_role('button',name='Street study').click();pg.locator('[name=consent]').check()
    pg.get_by_role('button',name='Submit exhibition').click();pg.get_by_text('Exhibition submitted for review.',exact=False).wait_for()
    assert len(submissions)==1 and submissions[0]['works']==[W] and submissions[0]['consent']
    assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
    pg.goto(url,wait_until='domcontentloaded');login();pg.get_by_role('button',name='Check in and view works').wait_for()
    assert calls.count('visit')==1
    pg.evaluate("sessionStorage.setItem('ps.horizon.kids','1')");pg.reload(wait_until='domcontentloaded')
    pg.get_by_text('This area is for adult artists. Return to your lessons.').wait_for();assert not errors,errors
    browser.close();print('Live event UI: explicit attendance, invitation, one-time city XP, scheduling, child gate passed')
