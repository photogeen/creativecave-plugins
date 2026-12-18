-- Run from the repository root with lua release/check_bank.lua.
local file=assert(io.open("panel/PanelPage.lua.in"))
local code=file:read("*a")
file:close()
local start=assert(code:find("local function bankTurn",1,true))
local finish=assert(code:find("local function waiting",start,true))
local turn=assert(load(code:sub(start,finish-1).."return bankTurn"))()
local slot={}
local access={}
NI={DATA={ParameterAccess=access,StateHelper={getFocusSlot=function() return slot end}}}
function number(p,n) return math.floor(p.v*n+.5) end
local p={v=0}
local shift=false
local page={ParameterHandler={Parameters={p}},Controller={getShiftPressed=function() return shift end}}
function access.setFloatParameter(_,param,v) param.v=v end
for _,n in ipairs({1,2,3,10,100}) do
    for i=0,n do
        turn(page,"MO",.001,number(p,n-1),n)
        assert(number(p,n-1)==math.min(i+1,n-1))
    end
    for i=n-1,0,-1 do
        turn(page,"MO",-1,number(p,n-1),n)
        assert(number(p,n-1)==math.max(0,i-1))
    end
end
shift=true
turn(page,"JN",.01,0,4)
assert(p.v==0)
turn(page,"JN",.01,0,4)
assert(number(p,3)==1)
shift=false
p.v=2/22
turn(page,"JV",.01,2,4,{0,1,2,19})
assert(number(p,22)==19)
local pending
function access.setFloatParameter(_,param,v) pending=v end
p.v=0
for _,x in ipairs({1,1,1,-1}) do turn(page,"MO",x,0,10) end
assert(pending==2/9)
slot={}
turn(page,"MO",1,0,10)
assert(pending==1/9)
print("Bank limits, SHIFT, sparse cards and delayed updates OK")
