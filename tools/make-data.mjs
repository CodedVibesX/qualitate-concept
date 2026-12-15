// Run from any directory with Node. Only the two exports in study-data.mjs ship.
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'

const seed=20261214
let state=seed
const random=n=>Math.floor((state=Math.imul(1664525,state)+1013904223>>>0)*n/4294967296)
function shuffle(list) {
  const copy=[...list]
  for (let i=copy.length-1;i>0;i--) {
    const j=random(i+1)
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
const options=object=>Object.entries(object).map(([id,label])=>({id,label}))
const date=days=>new Date(Date.UTC(2026,8,7+days)).toISOString().slice(0,10)
const weeks=Array.from({length:8},(_,i)=>({n:i+1,start:date(i*7),end:date(i*7+6)}))
const values=options({yes:'Yes',no:'No',unsure:'Undecided'})

const specs=[
  {
    id:'renewal',code:'RE',pickerQuestion:'Will customers renew?',
    themesLabel:'Reasons to renew',
    title:'Will employers renew their staff scheduling software?',
    subject:'Managers reviewing their staff scheduling subscription before renewal',
    reasonFor:'as a reason to renew',reasonAgainst:'would not affect renewal',
    roles:{scheduling:'Scheduling leads',payroll:'Payroll managers',branch:'Branch managers'},
    titles:["Scheduling lead|Regional scheduling lead|Lead scheduling coordinator","Payroll manager|Regional payroll manager|Senior payroll manager","Branch manager|Assistant branch manager|Senior branch manager"],
    industries:{care:'Home care',cleaning:'Cleaning services',hospitality:'Hospitality'},
    business:['Home Care','Cleaning','Inns'],
    sizes:{small:'Under 100 employees',mid:'100 to 499 employees',large:'500 or more employees'},
    themes:[
      ['coverage','Shift coverage','shift coverage'],
      ['payroll','Payroll sync','the payroll sync'],
      ['swaps','Shift swaps','the option to arrange shift swaps'],
      ['leave','Time off','the time off calendar'],
      ['training','Staff training','the ease of staff training']
    ],
    outcome:'Plans to renew this year',yesRate:63
  },{
    id:'pricing',code:'PR',pickerQuestion:'What would buyers pay for?',
    themesLabel:'Features worth paying extra for',
    title:'Which construction software features would contractors pay extra for?',
    subject:'Contractors choosing software for bids and work on site',
    reasonFor:'as a feature worth paying extra for',reasonAgainst:'is not worth the extra cost',
    roles:{estimating:'Estimators',site:'Site supervisors',project:'Project managers'},
    titles:["Estimator|Chief estimator|Senior estimator","Site supervisor|Lead site supervisor|Senior site supervisor","Project manager|Senior project manager|Assistant project manager"],
    industries:{electrical:'Electrical work',mechanical:'Mechanical work',interior:'Interior construction'},
    business:['Electric Works','Mechanical','Interiors'],
    sizes:{small:'Under 10 crews',mid:'10 to 29 crews',large:'30 or more crews'},
    themes:[
      ['takeoff','Quantity count','the automatic quantity count from plans'],
      ['offline','Offline access','offline access to drawings'],
      ['revisions','Plan revisions','a comparison of plan revisions'],
      ['photos','Site photos','a log of site photos'],
      ['guests','Guest access','guest access for subcontractors'],
      ['exports','Bid exports','a bid export for spreadsheets']
    ],
    outcome:'Plans to buy a higher tier this year',yesRate:42
  },{
    id:'switching',code:'SW',pickerQuestion:'Why do buyers switch?',
    themesLabel:'Reasons for switching',
    title:'Why are retailers switching payment providers?',
    subject:'Retail leaders who changed or reviewed their payment provider in the past year',
    reasonFor:'as a reason to switch',reasonAgainst:'was not a reason to switch',
    roles:{finance:'Finance leaders',engineering:'Engineering leaders',operations:'Operations leaders'},
    titles:["Vice president of finance|Finance director|Head of finance|Regional finance lead","Director of engineering|Head of payment engineering|Engineering manager","Head of store operations|Regional operations manager|Operations director"],
    industries:{grocery:'Grocery',apparel:'Apparel',home:'Home goods'},
    business:['Markets','Outfitters','Home Stores'],
    sizes:{small:'Under 50 stores',mid:'50 to 249 stores',large:'250 or more stores'},
    themes:[
      ['fees','Fees','the level of processing fees'],
      ['reliability','Reliability','checkout reliability'],
      ['support','Support','the quality of support'],
      ['payouts','Payout timing','payout timing'],
      ['returns','Refunds','the way refunds work']
    ],
    outcome:'Plans to switch in the next 12 months',yesRate:54
  },{
    id:'budget',code:'BU',pickerQuestion:'Where is spending going?',
    themesLabel:'Areas for more spending',
    title:'Where will warehouse operators spend more on technology next year?',
    subject:'Warehouse leaders preparing technology budgets for next year',
    reasonFor:'as an area for more spending',reasonAgainst:'will get no extra funding',
    roles:{warehouse:'Warehouse managers',systems:'Systems directors',transport:'Transport managers'},
    titles:["Warehouse manager|Regional warehouse manager|Senior warehouse manager","Director of warehouse systems|Regional systems director|Director of distribution systems","Transport manager|Regional transport manager|Senior transport manager"],
    industries:{food:'Food distribution',parts:'Parts distribution',packaging:'Packaging supplies'},
    business:['Food Supply','Parts Depot','Packaging'],
    sizes:{small:'1 to 4 warehouses',mid:'5 to 14 warehouses',large:'15 or more warehouses'},
    themes:[
      ['scanning','Scanning','barcode scanning'],
      ['network','Wireless coverage','wireless coverage'],
      ['routing','Route planning','route planning software'],
      ['training','Training','equipment training'],
      ['forecast','Demand forecasting','demand forecasting'],
      ['dock','Dock booking','dock booking software']
    ],
    outcome:'Plans to increase total technology spending next year',yesRate:59
  }
]

// For each theme, support and dissent have separate pools. Each holds three
// role observations, shared incidents and explicit decision clauses, in that order.
const words={
  renewal:[
    [
      [
        "I filled a Sunday shift from the bus last week.|I filled a breakfast shift while the kettle was still boiling.|I can offer an empty shift to the whole relief list at once.|I found cover for both halves of a double in ten minutes.|I keep a list of willing substitutes right on the rota.|I got three volunteers before I even put the phone down.|I posted a gap at six and had cover by ten past.|I sent out a Saturday opening and had a taker before lunch.|I can see who wants extra hours without waking anyone up.",
        "I can offer an open shift to all our relief staff at once.|I filled a last minute vacancy before breakfast.|I can find a replacement for an empty shift without calling every branch.",
        "I covered a holiday weekend without borrowing from another branch.|I can put a vacancy up from the floor and get on with work.|We found someone for the late shift while I was still on the train.|I don't have to stay late myself every time somebody calls out.",
        "I put a dawn start out at midnight and woke up to a taker|We covered a bank holiday before the first break|I can fill a gap with someone who wants those exact hours|We filled the late slot without calling anybody on leave|I found a replacement on the way to work|I had cover lined up before the sick call ended|I used the relief list twice during the snow last winter|We filled three gaps with one message|I find replacements by checking who wants an extra shift|I filled both openings for the holiday with local staff|I filled the evening gap before the morning handover|We had a replacement before the bus arrived|I posted an absence and a volunteer took the last two hours|I could see three available people for Sunday|Our relief worker claimed a night shift from home|I covered the front desk during a sudden absence|My phone showed a taker for the early start|We covered both weekends with volunteers|I found a substitute from the next branch|I offered the spare hours to one qualified team|I stopped calling people at bedtime for morning cover|We got a whole week covered during jury duty|My deputy filled the late slot during a meeting|I replaced a sick colleague before the doors opened|We got the weekend covered during a snowstorm|I found a Friday closer who wanted more work|Our standby list covered an unexpected double absence|I could see who could work beyond midnight|My last opening took two taps to fill|I got a volunteer for the public holiday|We found cover while the supervisor was travelling|I filled a full week without touching the phone list|We had a replacement on the floor by seven|My last vacant shift went to a returning temp|Our relief team picked up a gap during lunch",
        "I'd renew for the shift coverage alone|Filling those gaps gives me a reason to renew|The relief list is a big reason I'd keep paying|I'd argue for another year just to keep the open shift board|I'd miss that list enough to renew|Finding cover that fast makes me want to stay|The vacancy alerts make the subscription worth keeping|I'd vote to renew for the way we fill empty shifts|I'd put shift coverage first in the case for renewal|I'd back renewal on the strength of that relief list|I'd renew rather than go back to ringing down a list|I'd keep paying to see who can fill a shift|I'd renew for reliable shift coverage|I'd renew for the relief board"
      ],[
        "I still call my regular substitutes in order of seniority.|We have a fixed relief rota for absences.",
        "I see just as many emergency hours on the books.|We pay for a standby person at every branch.",
        "My deputy covers absences before I even hear about them.|We keep one person free to move between teams.",
        "We have to ask the union desk for cover|I fill any gaps at the weekly planning meeting|I can only offer hours to the person next in line|We have a relief supervisor on every shift|I tried posting openings and got no takers|I run a permanent standby team|We don't offer spare shifts online|I have to cover absences personally|Our agency supplies every replacement|I still ring substitutes one by one|Our night team never checks the vacancy board|We run fixed posts with designated backups|My site uses a separate relief service|I can fill vacancies by asking at handover|We barely get any takers online|I assign spare hours by seniority|Our branch has a dedicated relief line",
        "Posting openings won't affect my renewal vote|I wouldn't renew for the vacancy list|The relief list gives me no reason to renew|Whether we stay has nothing to do with those alerts|Shift coverage doesn't figure in my renewal decision|I wouldn't renew for the open shift board|I wouldn't stay for the shift alerts|The open shift list isn't a reason to keep paying"
      ]
    ],[
      [
        "I stopped typing Sunday hours into a second screen.|My roster goes straight to payroll when I approve it.|I can fix a missed punch before payroll takes the hours.",
        "I got my Fridays back when we stopped copying hours.|We finally get the right rate for shifts that cross midnight.|I reconciled the last pay run before my tea got cold.|I haven't keyed a shift by hand since spring.|My overtime totals now match the approved roster to the minute.|I caught a missing night premium in the preview.|We send three branches through in one payroll file.|I closed payroll on my own during a vacation week.|I match pay slips to the roster with one click now.",
        "I sign off the hours once and payroll gets them immediately.|My staff stopped coming in with short checks on payday.|I can trace a disputed hour all the way to the pay slip.",
        "My totals go straight to the pay clerk|I can catch a duplicate shift before payday|My last correction reached payroll in seconds|We stopped sending pay changes by email|We had a clean run even with a holiday premium|I can follow a shift from approval to payment|I closed the week without a single paper slip|We no longer have two versions of the hours|I got a missing shift onto the same pay run|I sent holiday pay straight from the roster|The hours appear in my wage file immediately|My pay totals reconcile without a spreadsheet|We caught a duplicate premium before paying it|I can correct hours before the bank file closes|I finished the pay run a day early|My night premiums finally arrive with the hours|We stopped losing overtime between systems|I can verify a payslip on my phone|I found an omitted allowance before payday|My pay file now includes both branches|We get hours and premiums in one export|I don't have to rekey the weekend roster|My payroll preview catches unsigned shifts|We stopped sending timesheets by post|I reconciled a split shift on the first attempt|We now submit Friday pay on Thursday|I can see whose pay changed after approval|My overtime checks take minutes now|I balanced a holiday run without a correction|Our casual workers get every hour paid on time|I can send a corrected payroll file myself|We used to key each hour twice|Our payroll clerk stopped chasing me for totals",
        "The payroll link is my best argument for staying|That payroll sync is worth another year to me|I'd rather renew than start copying hours again|I'd back renewal for the payroll feed|Sending hours straight to payroll makes me want to stay|I'd vote to keep the subscription for that transfer alone|I'd renew to keep payroll in step with the roster|The payroll check tips me toward renewal|I'd pay for another year of that payroll connection|I'd renew to avoid a second set of time sheets|I'd pay for another year to keep the payroll totals straight|That direct line to payroll makes me favor renewal|The hours feed is one reason I'd stay"
      ],[
        "I send a signed sheet to payroll on Thursday.|Our pay clerk only takes the hours on paper.",
        "I still have to enter split shifts by hand.|Our accountant runs payroll in a separate file.|We have a bureau that checks hours independently.",
        "I don't use the pay screen at the branch.|We hand off pay questions to the central office.",
        "I have to enter premiums in a different system|We use a bureau that refuses roster uploads|My office still checks each pay slip manually|Our head office does the wage calculations overnight|I still submit the hours on a signed form|I still upload a handwritten pay sheet|We use separate payroll software for agency staff|I send pay adjustments by phone|My payroll office rejects automatic updates|The weekly export misses our allowances|We enter all wage data at head office|I only submit a total for each branch|My clerk verifies every shift independently|We use a separate clock for pay|I can't use the export on our wage system|Our payroll vendor handles every correction|My branch signs off hours on paper",
        "The payroll link won't decide whether we renew|That transfer wouldn't persuade me to renew|Payroll isn't a reason for us to stay|That feed doesn't affect my vote on renewal|I wouldn't renew just to keep the payroll connection|The payroll sync has no bearing on our renewal|I see no need to renew for payroll|The pay file doesn't give me a reason to stay"
      ]
    ],[
      [
        "I can approve a swap without redrawing the whole week.|Our staff arrange their own trades over lunch.|I get one request instead of six texts about a swap.",
        "I can see who actually earned the hours after a trade.|My audit shows both sides of a shift exchange.|We stopped paying the wrong person for traded shifts.",
        "I let two parents trade mornings for the school run.|My team sorts out weekend swaps without coming to my desk.|I approved a trade while I was waiting for the lift.|I can now approve swaps without digging through notes on the fridge.|I can spot a bad trade before it leaves us short.|I have a clean record of who agreed to each exchange.",
        "We traded two Sundays without touching the rest of the month|I get a warning if a trade would leave a gap|I can check the terms of a swap on my phone|We have the staff agree on both dates before I sign|I can undo a bad trade without losing the original shift|We stopped losing swap requests on the noticeboard|I get fewer calls about who agreed to a trade|My crew traded a Saturday for two evenings|I can reverse an accidental swap|Our swap log stopped a dispute over Sunday|I approved a shift exchange without coming in|My deputy gets a notice for each agreed trade|We swapped two school runs in a minute|I can spot unsafe gaps between traded shifts|My team can ask for trades privately|Our night staff arrange swaps during the day|I can check both sides before accepting a trade",
        "Easy swaps are a good reason to renew|I'd keep paying for the swap screen|The way we handle trades makes me want to stay|The trade history alone makes the subscription worth keeping|I'd argue for renewal to keep those swaps simple|That swap tool gets my vote for another year|I'd push for another year just for the shift exchanges|My vote for renewal comes down to easy swaps|I'd renew rather than keep a separate swap book|I'd renew for the way it handles shift trades"
      ],[
        "I have fixed teams who never trade shifts.|Our union rules put swaps through a separate desk.",
        "I get the final hours regardless of any swaps.|We settle traded hours on a separate sheet.",
        "I still insist on a conversation before a trade.|My overnight crew won't use the swap screen.",
        "We never have two qualified people free to trade|I still require both people to sign the swap book|We rarely change the roster once it's up|I don't let people swap between sites|My team trades in person|I don't let new starters trade|My team can't exchange weekend duties|I have to record trades in a separate book|We keep a fixed rotation all winter|Our shift pairs never split up|I still arrange trades by text|We only permit swaps at the weekly meeting|I assign all changes myself|My deputies never authorize a trade|We log swaps in the break room|I can't trade across departments|Our crews prefer to trade face to face",
        "The swap tool doesn't count toward renewal|I wouldn't renew for shift trades|Swaps aren't a reason for me to stay|The trade screen makes no difference to my renewal vote|I'd leave swaps out of any case for renewal|Trades won't decide whether we keep the subscription|Easy swaps wouldn't persuade me to renew|The swap screen isn't a reason to keep paying"
      ]
    ],[
      [
        "I can see who's off for the school holidays in one place.|We caught two overlapping leave requests before either was approved.|I can plan summer shifts around the leave dates on screen.",
        "I can check unused vacation days without calling every supervisor.|My leave totals finally agree with the branch calendars.",
        "I keep the vacation calendar open while we plan weekends.|We spotted a whole team asking for the same Friday.",
        "I caught a clash with school break before approving leave|We can block out vacation days while we plan the month|I can answer a holiday request while the person is still here|My team can see which dates are already full|We have fewer arguments over who booked a Friday first|I mark a day off once and everybody sees it|I can check school breaks before approving leave|We settle vacation clashes on one screen|My staff see their remaining days immediately|I can reserve a training day on the leave calendar|Our leave history settled a holiday dispute|I approved a week off without opening another file|We can see leave requests from both locations|I managed summer holidays without a wall chart|My leave list flags overlapping requests|I can tell which weekends are already full",
        "I'd renew for the leave calendar|That view of time off is worth another year|I'd argue for renewal to keep that calendar|The shared leave view makes a strong case for staying|I'd keep the subscription to track those days off|The holiday calendar is a reason I'd renew|The time off calendar is one reason I'd keep paying|The calendar alone makes me lean toward renewal|I'd renew to keep planning holidays together"
      ],[
        "I pencil leave onto a wall planner in January.|My crew puts time off in a shared diary.",
        "We track vacation days in our benefits system.|I get leave balances straight from accounting.",
        "I still sign the paper holiday book.|We agree on vacation weeks at the staff meeting.",
        "Our vacation picks go through a yearly ballot|I use the calendar at the front desk|We have to enter leave in the benefits portal|I can't approve absences in the scheduling tool|My team settles the holiday list every January|We book leave through a union office|I only accept signed leave forms|My holidays are fixed in advance|I already have a shared vacation calendar|We arrange days off on a noticeboard|I get a monthly absence list|My staff request holidays by email|Our annual leave follows school terms|I check time off in the benefits portal|We resolve leave clashes at a team meeting|My supervisor handles all vacation requests",
        "The leave calendar won't sway me at renewal|Time off tracking gives me no reason to stay|I wouldn't renew for another calendar|Leave requests won't decide whether we keep the software|The holiday view carries no weight in my vote to renew|I see no case for renewal on the strength of that calendar|I wouldn't stay on the strength of leave tracking|That calendar gives me no reason to keep paying"
      ]
    ],[
      [
        "I had a new coordinator publishing shifts before lunch.|My relief scheduler learned the whole rota screen in one quiet morning.",
        "I showed the new clerk approvals in ten minutes.|We no longer need a trainer for the hours screen.",
        "My weekend lead learned it from a single example.|I taught the night supervisor on the walk to the office.|We had temps checking shifts on their first day.",
        "I can bring a new starter up to speed in one break|Our temps learn the roster from a single printout|We can teach a whole intake in one afternoon|My deputy picked it up on the first try|I hardly ever need to explain the same button twice|I showed the roster to a temp in minutes|We trained the relief crew over lunch|My newest colleague learned from the prompts|I taught the night team in one sitting|We stopped running formal induction classes|I only explain the shift screen once|Our deputies learned the controls without a manual|I taught two starters on a quiet shift|My assistant trained the next intake alone|We no longer book a separate training day|I can teach the basics during handover",
        "That quick start weighs in favor of renewal|I'd stay for the easy training|I'd renew to keep training that simple|We save enough teaching time to justify another year|I'd keep the subscription just for how fast people learn|Training new staff is a reason I'd renew|I'd renew to save time teaching new staff|I'd stay for the short training time"
      ],[
        "I still run a class for every new scheduler.|My last trainee needed a week of help.",
        "I teach the approval rules whatever software we use.|My clerks already know three scheduling systems.",
        "I have to sit with new starters for every step.|We budget a full morning to teach the roster.",
        "We pay a trainer a fixed fee every year|I use the same induction course either way|My team still needs a full practice week|I haven't had to teach a new starter in years|We always budget two days to teach the rota|I still need a trainer for each branch|We repeat the same class every winter|My last recruit struggled with the menus|I have experienced staff who rarely need help|We include roster training in orientation|I have a separate training provider|Our induction timetable is fixed|I have to explain the same steps every month|We teach the rota during paid shadow shifts|My team has no turnover|Our new starters follow a printed manual|I train every supervisor the same way",
        "Training won't sway my vote on renewal|Training time makes no difference to renewal|A quick start isn't a reason to keep paying|I wouldn't renew on account of the training|How fast people learn won't decide whether we stay|Training isn't part of my case for renewal|The training doesn't justify another year|I wouldn't keep paying for an easier first lesson"
      ]
    ]
  ],
  pricing:[
    [
      [
        "I spent most of Tuesday counting outlets on six identical floors.|I nearly missed a whole wing of fittings on our last bid.|I count the same symbols twice before I trust a total.|I had two people marking up the same plan last week.|I lose an hour every time a bidder asks for an alternate.|I was still tallying fixtures ten minutes before bids closed.|I once priced a job with half the fasteners missing.|I lose my place after about the fiftieth little circle on a plan.|I mark every item in red just to keep my place.",
        "I spend Friday checking a stack of material lists against the drawings.|We were twelve sockets short on the top floor.|My crew lost a morning chasing a missing box of fittings.",
        "I have a junior manager checking quantities every Friday.|We paid for a second delivery when the original count came up short.|I double check the material list before every order.",
        "I missed a row of sockets behind the legend|I spotted a missing batch of brackets just before we ordered|Our last job came up twelve pieces short|I found the same room counted on two sheets|I lost half an hour tallying couplings|I still count every little box with a pencil|We had to recount six pages after a late change|I ran out of highlighters halfway through the plans|I need a quick way to total repeated symbols|My last count missed a whole floor|I counted the same lights on both drawings|We missed a whole row of switches|I overlooked the equipment on a roof plan|My bid was short by fourteen outlets|I spent Saturday counting identical rooms|We lost a day checking the fixture list|I counted one floor twice|We ran out of fittings before inspection|I need a count for every drawing revision|I missed the symbols hidden under a note|My supplier found a gap in the order|I found sixty more brackets on the detail sheet|Our materials list disagreed with the marked drawing|I miscounted a mirrored layout|My last bid missed three service rooms|I had to total every column by hand|We paid express freight for a counting error|I need to trace each item back to the plan|My team spent lunch tallying symbols|I checked four versions of one floor|We duplicated the quantities on a stairwell|I missed a symbol in the basement|My order was short by a dozen units|We spent two evenings checking counts|I need to separate existing equipment from new items|I found three missing boxes at delivery|My highlighter covered a row of small symbols|I lost count halfway through a hospital floor",
        "I'd pay extra for a count I could check on the drawing|Automatic counts would be worth another fee|I'd buy the counting tool and check the odd bits myself|There's room in our budget for something that counts from plans|I'd pay for a second tally before we commit|A small charge for counting would be fine by me|I'd pay extra for the quantity tool|I'd spend a little more to catch a missing item early|I'd pay more to see every counted item marked on the plan|I'd pay a premium for a count I can trace back to the sheet|A second count from the drawing is worth extra to me|I'd pay extra to catch missing materials before we order"
      ],[
        "I measure most work by length or area.|Our suppliers include a full count with each price.",
        "I check quantities against what actually arrived on site.|We order by the pallet and return the surplus.",
        "I get quantities from a separate estimating firm.|My team has to sign off a manual count anyway.",
        "I buy by the finished room|Our wholesaler does the count free of charge|I price work by the square foot|Our orders come in standard kits|I rarely get a drawing detailed enough to count from|My supplier measures the entire order|I only quote a lump sum|We count from a physical sample|My work has few repeated items|I already have a quantity tool|All my orders come as kits|I get a signed materials schedule|We take measurements from the actual room|I can count the items in minutes|Our drawings rarely use standard symbols|My contracts are for labor alone",
        "I'd skip the extra charge for counting|Automatic counts aren't worth a premium here|We wouldn't buy another tool for quantities|I wouldn't pay more for a counting tool|I wouldn't pay for automatic counts|I'd pass on the fee for the quantity tool"
      ]
    ],[
      [
        "I price changes in the trailer where the signal drops.|I walk basements with a stack of folded plans.|I check details during site visits far from town.",
        "I lose the drawing on my tablet three steps past the service lift.|I took a screenshot of every sheet before going underground.|I lost the drawing halfway through a concrete stairwell.|We had six people waiting while a floor plan loaded.|I can see the crane from here but can't get a signal.|I keep a paper set in the van for the basement.|Our trailer gets internet days after the crew arrives.|I had to walk outside in the rain to read a detail.|I get one bar if I stand by the gate.",
        "I do my walkthroughs before the site office gets connected.|We lost half a day when the site router went down.|I keep finding old paper sets in rooms without reception.",
        "We lose service below the parking deck|I had to lean out of a window to download a plan|We spent a day with a dead router in the site office|I keep a set of old printouts in the truck for dead spots|My tablet goes blank inside the stair tower|I visit rural jobs without a signal|I lost half my morning waiting for a drawing to load|We start on site before the internet goes in|I keep carrying paper copies under my arm|I lost reception on the roof|My phone goes blank in the service shaft|I need to open plans inside a tunnel|We start before the router arrives|I had to borrow a hotspot on site|My drawings froze in a concrete room|We took paper plans into the lift pit|I need drawings in a remote field office|My last basement visit took two trips|We work inside a metal enclosure|I couldn't open the detail at the gate|Our site has no phone coverage|I had to wait for a passing truck with internet|I couldn't download a plan during inspection|My crew works on an island|We open plans on the road|The network cuts out behind our storage shed|I need drawings on a disconnected tablet|My phone loses service near the pumps",
        "I'd pay to carry the current drawings offline|I'd pay to pull up plans without a signal|I'd buy a copy that works without reception|Local access to the plans is worth a few dollars more|I'd pay extra to keep the sheets on my tablet|I'd pay for drawings that open in airplane mode|Offline viewing is the one extra I could justify|Keeping the plans on the device would be worth the fee|I'd pay more to take the plans into a dead spot|I'd spend extra on a set of drawings that loads locally|I'd pay a premium to open the right drawing anywhere|I'd buy a version that stores the whole set on my phone"
      ],[
        "I do the entire bid from my office.|We work off a shared drive at our desks.",
        "I carry laminated plans on every walk.|Our sites have a working connection before we start.",
        "I get a printed set with every job.|I review drawings back at the office.",
        "I can reach the site network even in the basement|Our clients insist on stamped paper plans|My work stays in the office|I always print the sheet I need before a visit|We already save copies on the laptop|We already cache the plans overnight|I always take a printed set|Our job sites have permanent internet|I review everything before leaving the office|We use a dedicated site network|Our foreman carries a marked book|I can download a file for free|We have service in every work area|I work beside the site router|My client issues printed drawings|I never check plans away from my desk|My office has a dedicated plan server|We open the plans on a fixed monitor|We share a wired workstation in the trailer|Our sites have a private network|I can use the client connection",
        "I wouldn't pay for offline access|I wouldn't pay a premium for offline drawings|I'd pass on the fee for downloaded plans|We'd save our money on offline viewing|I'd leave offline access off my bill|I see no reason to pay extra for local copies"
      ]
    ],[
      [
        "I found a shifted wall after we'd sent the bid.|I hold two printouts up to the light to spot changes.|We have to price every revision by Friday.",
        "I built from sheet seven before anyone flagged the new revision.|My crew had to move a row of brackets twice.|I circle changes by hand for the morning meeting.",
        "I spent Sunday comparing two sets of nearly identical drawings.|We missed a door that moved just a foot.|I had to explain a change order with two stacks of paper.|I got a revised set with no changes marked.|I lost a day checking which rooms had changed.|My architect quietly moved a riser between issues.",
        "I missed a moved opening on the second issue|My last drawing came back with a new date and no notes|We installed a section from an old sheet|I can't see small dimension changes at that scale|I had to trace a wall through five revisions|We found a change after the materials went out|I compare revisions page by page over lunch|I missed a room number change|We built from a superseded detail|I spent a weekend finding altered notes|My crew followed an old ceiling height|We overlooked a deleted opening|I need to compare two tender issues quickly|My customer moved a partition twice|We ordered against the wrong revision|I missed a changed material specification|My set came without revision clouds|I compared seven sheets after a late update|We delayed work to check a changed dimension",
        "I'd pay for a view that highlights the difference|I could justify buying a revision comparison tool|I'd spend more to see both versions overlaid|A drawing comparison would earn its fee on one job|I'd gladly pay to see what moved in red|We'd upgrade for a clear map of the changes|I'd pay for a list of differences by sheet|I'd cover the fee for a tool that circles changes"
      ],[
        "I get a list of revisions with the tender.|My estimator checks changes in our existing drawing software.",
        "I work from a marked print that the designer signs.|We get a fresh sketch for every change.",
        "I make the designer walk me through each revision.|We already compare drawings in the design office.",
        "I use the change register in the bid package|Our architect sends a marked comparison with every set|We only build from signed change orders|I have a viewer that already marks differences|I won't rely on an automatic comparison for approval|I receive marked sheets every time|Our designer lists all changes|I have a free drawing comparison tool|My supplier handles the revisions|We track changes in a signed register|I only see the final issue|Our drawing clerk does the comparison|We rarely get a second drawing|I check revisions on a light table|Our contract requires a separate change letter|I follow the architect's red marks",
        "I wouldn't buy another way to compare plans|A revision overlay isn't worth an extra fee|We wouldn't pay for a comparison tool|I'd save the money on plan comparisons|I'd pass on the fee for revision checks|I wouldn't pay extra to compare two drawings"
      ]
    ],[
      [
        "I need pictures to price work behind finished walls.|I keep losing the site pictures that go with our allowances.",
        "I photograph everything before the ceiling closes.|I had to dig through my phone to prove where we stopped.",
        "I spent an afternoon finding proof of a completed repair.|We lost a dispute over an undated photo.|I need a picture of every room at handover.",
        "I need proof of what was there before demolition|I lost the pictures from the first inspection|Our client wants a picture behind every invoice|I spent an hour matching photos to room numbers|My phone is full of unlabeled site pictures|I want a record before the walls close up|I need photos before the trench closes|My client asked for proof of delivery|We lost pictures from a phone upgrade|I need an image of each finished room|Our last dispute hinged on a date stamp|I can't find the photos from the first visit|My supervisor needs pictures of concealed work|We have photos scattered across five phones|Our invoices require progress pictures|I photographed the same defect twice|I need a searchable gallery for handover|My team mixed up two similar rooms",
        "I'd pay for a photo log by room|I'd buy a dated picture archive for each job|A searchable photo book would be worth the upgrade|I'd spend extra to keep pictures with the plans|The photo log is worth a small monthly fee|I'd pay a little more to file pictures by location|I'd spend extra for photos attached to each job"
      ],[
        "I get all the site photos in the bid folder.|I only need a few pictures for a price.",
        "We already file photos by floor and date.|I put pictures straight into the daily diary.",
        "I have a shared album for each job.|Our client gives us a place to file pictures.",
        "We use the client's camera app|I only take a picture if a problem comes up|I save the photos with the invoice|Our inspector keeps a dated photo book|I can search the shared album by location|I attach pictures directly to my invoices|We use a shared camera on site|My client keeps the photo diary|We don't permit cameras on this job|I file my pictures in a dated folder|Our insurer supplies a photo app|I only photograph damage|We keep progress pictures with the daily report|I already have cloud storage for site photos|My crew sends one picture per day|I can find everything on the site phone",
        "A paid photo archive would be wasted on us|I wouldn't pay twice for picture storage|I'd pass on the photo log upgrade|I wouldn't pay extra to file pictures|Another picture archive isn't worth paying for|I wouldn't pay extra to store photos"
      ]
    ],[
      [
        "I send bid packages to a dozen trades every week.|I spend hours resending plans to outside bidders.",
        "I need the next crew to check the details before arriving.|I have three trades chasing me for the latest drawing.",
        "I give each subcontractor a different folder to check.|I spent Monday sorting out who got the right files.|We need to share one sheet without showing the contract.",
        "I need the outside trades to read the latest detail|We sent the wrong drawing to a subcontractor twice|I spend Monday mornings resending expired links|We need to share a ceiling plan without giving away prices|I want to see which trades have opened the new file|Our plumber keeps calling for details|I need a read only account for suppliers|My subcontractor missed a revised sheet|We can't share the full bid directory|I mail drawings to six trades separately|Our installer needs access for two days|I want to share drawings without prices|My supplier needs to check dimensions remotely|We still courier plans to outside crews|I have to chase confirmations from trades|I want a link that expires on Friday",
        "I'd pay for guest accounts with limited access|An outside login would be worth a little extra|I'd buy a pass for the subcontractors|I'd pay for the upgrade to get guest seats|I'd pay extra for a guest link to save time|I'd spend more to share just one sheet at a time|I'd pay extra for a guest link I can turn off"
      ],[
        "I send a single bid file by email.|We invite the same two subcontractors every time.",
        "I hand out the relevant sheets each morning.|My regular trades already have their own copies.",
        "I have to share files through the owner's portal.|Our subcontractors refuse another password.",
        "We keep the whole job in house|I have a free folder for outside trades|Our clients block guest accounts|My bidders want a file they can print|I already have access for every trade under our main license|We never invite outside bidders|My trades insist on emailed plans|I use the owner's guest seats|Our subcontractors collect printed sets|We already share the job folder|My supplier refuses portal invitations|I only work with internal crews|Our contract blocks outside access|I send a single drawing to each trade|We have free guest links already|I don't give suppliers access to our system",
        "I wouldn't budget for guest seats|Paid guest access doesn't interest us|I'd turn down an extra charge for outside logins|We'd skip the subcontractor upgrade|I wouldn't spend more on outside access|I wouldn't pay extra for outside access"
      ]
    ]
  ],
  switching:[
    [
      [
        "I found a new charge on every small card payment.|Our fee bill climbed even though sales were flat.|I counted four separate charges on a single sale.|We pay the same minimum on a tiny basket as a full one.|I had to explain a second rate increase in nine months.|My statement runs to twelve pages of little deductions.|We lost our volume discount when they changed the tiers.|I ran last month's receipts at the new rate and nearly fell off my chair.|I had to revise the budget when the flat fee doubled.|I spotted a monthly charge for terminals we'd returned.",
        "I traced an extra charge to every retry at checkout.|We get billed for a lookup even when a card is declined.|I added up the gateway charges in our logs.",
        "I see the card charge eat most of the profit on small sales.|We pay a fee even on a spare reader in a drawer.|My store budget took a hit when the card rate went up.",
        "We pay for approvals even on sales we reverse|I found a separate charge for each till|We lose most of the margin on small baskets to card fees|I saw the debit rate climb twice|We pay a premium on cards from abroad|I found a fee attached to every manual entry|We get billed even for quiet lanes|I can see the margins shrink on every tap|Our small sales cost more to process than to pack|I have three different rates for the same transaction|We paid a fee on a cancelled sale|I found a new line for contactless payments|Our statement includes a second gateway charge|I pay a monthly minimum for seasonal lanes|We lost our discount on small orders|My bill went up after the terminal swap|I found a charge on failed payments|Our card costs rose faster than turnover|I see two different fees for debit|We pay a surcharge on every return|My card minimum swallowed a small basket|I noticed the service charge doubled|We get billed per device even in storage|I saw a percentage added to the flat rate|Our online sales attract a higher rate|I paid for an unused till all quarter|We lost the promised rebate|I found a charge for checking card details|Our evening batch costs extra|I have to budget for a new network levy|We paid more after extending opening hours|My fee comparison showed a wide gap",
        "I'd switch for a lower processing rate|Those fees give me a reason to change providers|The card bill alone makes me want to switch|I'd move to a provider with fewer charges|Our processing costs are a reason to switch|I'd change providers to get that fee off the bill|I'd switch to cut the card rate|I'd move for a cleaner rate alone|The extra charges make me favor a switch|I'd take my business elsewhere to lower those fees|I'd change processors to get a cap on fees|I see a case for switching on cost alone|I'd switch for a single flat rate|I'd switch for lower fees"
      ],[
        "Our effective rate has barely moved in two years.|I checked three offers and the fees came out even.",
        "I priced the gateway calls and found pennies of difference.|We get the same network rate on either platform.",
        "Our contract fixes the card rate for another year.|I can predict December's fees to the dollar.",
        "I checked the new rate against our old bill and it came out even|We negotiated a cap on fees|My monthly card costs have been steady|Our rates already match the best offer|I found very little difference in the bids|I checked a year's fees against the contract|Our rate is guaranteed through winter|We get a volume rebate|I pay one flat rate on every card|My last quote was almost identical|We have a ceiling on charges|I see no new fees on our statements|Our costs fell with volume|We negotiated away the service charge|My alternative quotes were higher|I checked the debit rate last month",
        "Fees wouldn't make me switch|I wouldn't change providers over the price|Processing costs give me no reason to move|I wouldn't switch for a different rate|The bill doesn't justify changing providers|I'd rule out a switch based on fees alone|A lower fee wouldn't persuade me to switch|I wouldn't leave over processing charges"
      ]
    ],[
      [
        "I saw a hole in Saturday sales when the readers froze.|We wrote off baskets abandoned during a card outage.|I had to reconcile a stack of sales after the tills went dark.",
        "I watched every lane time out within the same minute.|We lost card approvals twice on a payday Friday.|My pager went off for frozen checkouts three Saturdays in a row.|I traced the queue at the tills to a stalled gateway.|We had one bad terminal update freeze a whole district.|I saw retries pile up for eleven minutes before lunch.|I had to restart the payment service during a sale.|Our backup connection failed right along with the main one.|I could see the approvals stop as soon as traffic peaked.|We spent a weekend nursing a flaky card connection.",
        "I stood at the door telling people we could only take cash.|We had a queue back to the stockroom when the readers stopped.|I opened every till and still couldn't take a single card.|My evening crew had to park full baskets by the door.",
        "I lost the whole front row of tills on Saturday|We had to write down sales for half an hour|Our readers kept dropping out over lunch|We stopped taking cards for most of the morning|My phone lit up when the checkout screens froze|We turned people away during a weekend rush|I lost a line of customers waiting for approvals|We had to reboot every terminal twice|Our card service failed during the afternoon rush|I saw every lane freeze at lunch|Our online payments stopped during a sale|We lost approvals on a busy evening|I had to ask customers for cash twice|Our backup terminal went down too|My queue reached the shop entrance|We took cards by phone during an outage|I watched approvals stall at closing|Our tills rebooted in the middle of trade|I lost connection on the busiest lane|We couldn't take contactless payments all morning|My staff had to park unfinished sales|I saw a dozen timeouts in a minute|We reopened two lanes after a restart|Our card queue grew during a network failure|I lost the weekend rush to an outage|My team reset the readers four times|I watched paid orders hang for minutes|We shut the express lane during a fault|Our last outage lasted through breakfast|I saw all the readers drop together",
        "I'd move for a more reliable checkout|I'd switch to keep the tills running|Downtime gives me a reason to change providers|Keeping the lanes open is worth a switch to me|I'd change providers to avoid another outage|I'd move for a steadier connection at the till|Reliability makes me lean toward switching|I'd switch for a checkout we could count on|Fewer interruptions would justify changing providers|I'd switch for readers that stay online|I'd change processors for fewer frozen lanes|I'd move for a checkout that holds up at peak times|I see a case for switching on uptime alone|I'd switch to keep taking cards through the rush"
      ],[
        "I haven't seen a missing hour in the sales figures.|We took cards all the way through our busiest weekend.",
        "I checked the logs and found no gap in approvals.|Our failover worked the one time we needed it.|I can count the lost transactions on one hand.",
        "I can't remember the last time a lane went down.|Our readers stayed up even during the holiday rush.",
        "We haven't lost a card sale to downtime in months|I checked the busiest hour and every card cleared|Our card service stayed up during the last power cut|My last outage was a fault in our own router|We have a backup that takes over immediately|I had uninterrupted sales all winter|Our spare reader works immediately|We stayed online during the storm|My busiest till never timed out|Our last sale went through without delay|I rarely see a failed connection|We recovered from a power cut instantly|I tested the backup during a busy period|My staff haven't reported a freeze|We ran through the holiday rush without a fault|I watched a whole shift without a timeout",
        "Reliability isn't a reason to switch|I wouldn't move on account of downtime|Keeping the tills running gives me no reason to change providers|Uptime wouldn't make me switch|I see no case for changing providers over outages|I'd rule out a switch on reliability alone|I see no reason to move over uptime|A different uptime promise wouldn't get me to switch"
      ]
    ],[
      [
        "I waited nine days for an answer about a missing credit.|We got three different explanations for one adjustment.|I had to chase a statement correction through four departments.",
        "I sent a trace on Monday and got a script back on Friday.|We can't get an engineer on the line after five.|I explained the same error to three people in an hour.",
        "I spent half my lunch break on hold with a reader in my hand.|My store lead got a ticket number and nothing else.|I rang the weekend line and it went to voicemail.|Our replacement reader sat in a depot while we waited for help.|I had to repeat the branch number on every transfer.|I left two messages about a broken keypad before anyone rang back.",
        "We got an answer three days after the store reopened|I was asked for the same receipt four times|My ticket went in circles for a week|I spent forty minutes waiting to speak to a person|Our evening calls go straight to a recording|I had to find a fix myself before anyone answered|My ticket closed without an answer|I was sent to three support desks|We waited a week for a replacement cable|I spent Saturday chasing a case number|Our branch couldn't reach the service desk|I had to send the same receipt twice|My technician missed the appointment|I got a standard reply to an urgent fault|We called the helpline during an outage|I waited on hold past closing|My support request disappeared from the portal",
        "I'd change providers for better support|I'd switch for someone who picks up the phone|That kind of service makes me want to move|Poor support gives me a reason to switch|I'd take a different provider for a quicker answer|I'd switch for help outside office hours|I'd move to a provider with a better help desk|I'd move to get a technician on the first call|I'd change providers for help when the shop is open"
      ],[
        "I have a direct number for billing questions.|We usually get a corrected statement the same day.",
        "I can reach a technician even on Sunday.|Our support contact reads the logs before calling back.",
        "I got a replacement reader before the next shift.|My supervisors know exactly who to call.",
        "I get a useful answer within minutes|Our support team checks in after every repair|We have a technician on call at weekends|My last ticket was settled in one call|I can reach the help desk before opening time|Our technician arrives before opening|I get replies during evening shifts|We have a named support contact|I got a replacement within hours|Our ticket was resolved on the first call|I reached a specialist without a transfer|My queries get answered in writing|We can call a local engineer|I receive updates throughout each repair|My branch gets weekend coverage|We have a direct line for urgent disputes",
        "I had no reason to switch over support|Service wouldn't make me change providers|I wouldn't switch for a different help desk|The support line gives me no cause to move|I see no case for switching over service|I'd rule out a change of provider over support|Faster support wouldn't get me to switch|I wouldn't move for a different service team"
      ]
    ],[
      [
        "Our Friday receipts don't hit the bank until Wednesday.|I had to borrow against sales we'd already made.|I move cash between accounts while we wait for deposits.",
        "I can see a closed batch sit for days before settlement.|We send the file at six and still miss the cutoff.",
        "I wait until midweek to see the weekend money.|We can't release a supplier order until the card money lands.",
        "We wait three working days for the weekend receipts|I can see a gap between closing the till and getting paid|Our deposits arrive too late for the supplier run|I lost a discount waiting for Friday's deposit|We had a batch sit unpaid through a long weekend|My deposits arrive two days late|I missed payroll waiting for a payout|Our weekend money appears on Thursday|We had to cover stock from reserves|I waited four days for a large batch|Our bank holidays delay settlement|My last deposit missed the rent date|We can't order stock until funds arrive|I have money tied up every Monday|Our Wednesday batch settled after the weekend|We pay interest waiting for card receipts",
        "I'd switch to get those deposits sooner|The wait for payment makes me favor a switch|Faster settlement is a reason I'd move|I'd change providers for next morning deposits|That delay makes me want to switch|I'd move to a provider that pays out sooner|I'd switch for a shorter wait between sale and deposit|I'd change processors to get the weekend money earlier"
      ],[
        "I get the full deposit by breakfast the next day.|Our bank balance matches the settlement calendar.",
        "I can trace each batch to a deposit on schedule.|Our nightly file clears well before the cutoff.",
        "We see yesterday's takings when we open.|I can plan around the weekend deposit schedule.",
        "Our money clears on the day we expect it|I get deposits before the first bank run|We have room for a weekend delay|I haven't had to chase a deposit in years|Our bank confirms payment every morning|We get the money that evening|I can see deposits by nine|Our payouts follow the agreed timetable|My accounts settle before rent is due|I have enough cash for the weekend|We get funds even on holidays|Our deposit arrived ahead of schedule|I see no gap in the bank statement|Our bank releases every batch overnight|We collect card takings daily|I checked every payout last month",
        "Deposit timing wouldn't make me switch|I wouldn't switch over the payout schedule|The wait for funds gives me no reason to change providers|I wouldn't move just for faster settlement|Deposit speed doesn't justify a switch|Our payout schedule isn't a reason to move|Earlier deposits wouldn't persuade me to leave|I'd rule out switching over payout timing"
      ]
    ],[
      [
        "I have to match each refund to a paper slip.|We credited a customer twice when the first reversal hung.",
        "I wrote a separate routine just to reverse partial payments.|We still can't refund one item from a split payment.",
        "My staff need two keys and a phone call for a refund.|I held up a line trying to return one item.|We have to send customers back to the original branch for credit.",
        "I had a credit stuck for a week|We have to reverse the entire basket for one return|Our oldest reader refuses partial refunds|I had to chase a missing credit twice|We still key in every return by hand|I waited days to reverse a sale|Our returns need a manager's code|We can't credit one item separately|My customer received the wrong refund|I had to call support to issue a credit|We can't reverse a sale at another branch|Our refund screen keeps losing receipts|I tracked a missing reversal for a week|My staff still use paper credit slips|We can only refund the original basket|I struggled to credit a partial order",
        "I'd change providers for easier refunds|The refund process gives me a reason to switch|I'd switch for a cleaner way to issue credits|I'd move to a provider that handles returns better|Simpler refunds would justify a switch for me|I'd switch to make partial refunds easier|I'd switch to get credits back to customers sooner|I'd leave for a simpler way to handle returns"
      ],[
        "I can match every credit to the sale on one screen.|We balance refunds with the rest of the batch.",
        "I can reverse one item with a single request.|Our return tests pass even on split payments.",
        "I just scan the receipt and the credit goes through.|My newest cashier handled a return without help.",
        "I can issue a credit with the original receipt|Our refunds usually clear overnight|We have a simple process for exchanges|My last partial return took seconds|I get a clear reference for each reversal|We issue refunds from any lane|I can credit a single item easily|Our refund receipts are clear|I can trace returns by reference|My last reversal cleared instantly|We handle partial credits without help|I have a direct returns button|Our system accepts returns at every store|I can reverse a duplicate tap at once|We have a clean credit history|My staff handle exchanges in seconds",
        "Refunds aren't a reason to switch|I wouldn't move over the returns process|I see no reason to change providers over credits|Returns wouldn't make me switch|I wouldn't change providers for different refund tools|The refund process doesn't justify a switch|I wouldn't move for quicker refunds|Changing providers over returns makes no sense to me"
      ]
    ]
  ],
  budget:[
    [
      [
        "I still have pickers sharing one scanner between three aisles.|We had to count a whole bay again after a label went unread.|I lose the first ten minutes of every shift handing out readers.|My night crew still writes pallet numbers on gloves.|I borrowed six handhelds just to finish the last stock count.|We had a pallet leave with the wrong batch number.|I watched a picker key in a code with twelve digits.|I have a drawer full of scanners with cracked screens.|My receiving team queues for a working reader every morning.",
        "I have seventeen repair requests for the same model of scanner.|We can't read the new square codes on half our devices.|I retired another batch of handhelds on Friday.",
        "I need drivers to scan each pallet as it leaves.|I lost track of a pallet after rain soaked the paper tags.|I still get paper manifests with numbers crossed out.",
        "We missed a pallet when the barcode tore|I had to key a batch number by hand in the rain|We needed a second pass to read the faded tags|I see queues at the charging rack|I keep finding readers held together with tape|Our oldest scanners can't read the new labels|We borrow handhelds from receiving every morning|I lost a tote after a missed scan|We put two people on one reader at the busiest door|Our last barcode reader failed in the cold|I still type damaged label numbers|We have no spare scanners for returns|I saw a picker waiting for batteries|My night shift borrows readers from dispatch|We lost a batch after a missed scan|I keep finding unreadable pallet labels|My last scanner repair took weeks|We can't scan the smallest labels|I have a queue at the barcode station|We need readers that work through shrink wrap|Our scanner stops halfway through a shift|I found duplicate labels on two crates|We still count returns on paper|I lost a morning checking missed scans|My receiving clerk keys in every serial number|We have new cartons with tiny barcodes|I found tape over a broken lens|Our old scanners won't pair with the carts|We added a line without a scan station|I need readers at both ends of the belt|Our scanner batteries run out by lunch|I have a shelf of failed scan heads|We misread two pallet codes last week|My team carries one reader between floors|Our loading crew has no mobile scanner|We had to scan the same crate three times|I found a picker photographing labels for later|My packing station lacks a working reader|I watched two crews wait for a handset|Our latest stock check missed a whole rack|We need to read codes on curved boxes",
        "I've put more money into next year's scanner order|We're adding a line for extra barcode readers|I got a bigger allowance for scanning equipment|Next year I'm spending more on handhelds|I secured extra money for ten more scanners|I've doubled the amount we can spend on readers|We set aside extra money for the scanning kit|I'm increasing the scanner budget first|I'm spending more to give each team a working scanner|I've raised the budget for replacement readers|I have extra funds for barcode equipment next year|We're putting more into scanning at the dock"
      ],[
        "I have spare handhelds charging at every door.|We replaced the oldest readers this spring.",
        "I have enough scanners under warranty to cover failures.|We renewed the reader contract at the old price.",
        "My drivers already carry readers in every cab.|We scan at the dock with equipment we own.",
        "My spare readers have hardly been touched|We have a service contract covering broken scanners|I replaced every handset last quarter|We get readers with the equipment lease|Our recent barcode trial made no difference|My new readers last two shifts|We have a scanner at every station|Our scan error rate is already low|I have spare batteries in every aisle|Our scanner supplier covers repairs|We rent handhelds at a fixed rate|I can move a spare reader from returns|My newest scanners read through plastic|We finished the barcode rollout|Our replacement devices are under warranty|I have no unfilled requests for readers",
        "I kept the scanner budget flat|We're buying no extra readers next year|I cut next year's barcode equipment budget|There's no increase for scanning in my plan|We aren't raising the reader allowance|We won't spend more on handhelds"
      ]
    ],[
      [
        "I have a dead spot at the end of aisle nine.|We lose the connection behind the tall racks.|I see pickers walk back to the office to sync a cart.",
        "I mapped the signal and found three blank corners.|We drop connections when both loading doors close.|I watched a tablet lose the network between two steel racks.|My logs show a queue of uploads when the trucks arrive.|We added shelving right across the wireless signal.|I counted twenty devices sharing one old access point.|I still have a temporary antenna taped to a beam.|Our handhelds go offline every time we open the overflow shed.|I can see the network slow down at shift change.",
        "My drivers stand outside the office to send their paperwork.|We lose the yard connection halfway to the gate.|I can't get a live update from the last loading bay.",
        "Our last bay has no signal|I found a corner where the devices never sync|We lose updates under the metal stairs|My tablet only connects by the office door|I can see uploads stall in the far aisle|We have weak reception along the loading wall|I counted six network drops on one walk|Our night crew waits for a connection in the yard|I get complaints about wireless coverage at every handover|I lose wireless service near the ramp|Our tablets drop out beside the coolers|We still have one antenna for two buildings|I had to reconnect between bays|The network vanishes at the fire doors|My handheld loses its link behind full pallets|We upload from the break room|Our loading yard gets a weak signal|I have to walk outside to sync|Our new mezzanine blocks the signal|We can't reach the network in the annex|My staff copy orders when the signal fails|I saw an upload take six minutes|We have a wireless gap at the back gate|Our delivery team connects through a phone|I need coverage on the upper shelves|We still lose the network at shift change|I watched the signal drop near the lift|Our access point overheats every afternoon|My last survey missed the new storage wing|I need a connection at the guard booth|We work offline in the overflow yard|My team waits for the network every morning|We moved a desk just to get a signal",
        "We're adding money for wireless coverage next year|I added extra money for access points to the capital plan|I've asked for a bigger network budget and got it|More of my budget is going to the wireless network|We approved a bigger wireless budget|I'm adding funds for a stronger wireless signal|We set aside more for antennas at the far end of the building|Next year I get extra money for wireless coverage in every aisle|I've increased the budget for access points|We're putting extra funds into better wireless reception|I have more money for the warehouse network|We're increasing what we spend on wireless coverage"
      ],[
        "I can get a connection right out to the fence.|We fixed the last dead spot in the spring.",
        "I finished the wireless rebuild under this year's budget.|Our signal checks came back clean on every floor.|I have enough spare antennas to cover the new space.",
        "My drivers can upload from any bay now.|We have good reception all the way to the gate.",
        "Our network reaches the new loading area|I measured a good signal in every aisle|We installed spare access points in May|I removed the last dead spot with a spare antenna|Our last survey found no gaps|We finished installing antennas last summer|I get a strong signal by the gate|We have spare network capacity|Our wireless contract includes upgrades|I can connect in every storage room|My tablets stay connected across shifts|We fitted repeaters last year|Our last network check passed|I have no open wireless complaints|We extended coverage under the existing contract|I can sync from the farthest bay|We tested the new shelving without losing signal|I have full reception from the cab|I can reach the network in both sheds|Our wireless overhaul finished in June|I renewed the service at a fixed rate",
        "I left wireless spending where it was|We won't put more money into coverage|The network gets no increase next year|I trimmed the wireless allowance a little|Wireless coverage gets the same money as last year|We're cutting back on network upgrades"
      ]
    ],[
      [
        "I keep moving pallets when the delivery order changes.|We staged a whole truck in the wrong stop order.|I still sort the morning loads with a paper map.",
        "I have two planners trading spreadsheets to build one route.|We can't feed delivery windows into our old map tool.|I wrote a rough mileage check for dispatch last winter.",
        "I saw two of our trucks on the same street within minutes.|My dispatcher spends Sunday night sorting Monday stops.|I still draw half the rural routes in pencil.|We paid overtime for a detour nobody spotted.|I had a driver double back across town for one stop.|My morning route has six schools with different delivery windows.",
        "We sent a truck across the river three times in one day|I found two deliveries to the same address on separate runs|Our dispatch map misses the morning restrictions|I still see trucks backtrack at the end of a run|We missed the last delivery window twice|I need to fit returns into outbound routes|My drivers double back after lunch|We missed a school delivery again|I found two trucks covering the same street|Our dispatch map ignores weight limits|We keep routing vans into rush hour|I had to redraw a route during a closure|My planner can't combine nearby drops|We sent a driver across town for one box|Our returns run adds an hour|I found a shorter route on paper|My morning schedule missed a bridge closure|We deliver out of sequence every Friday|I still plan stops with pins on a wall|Our dispatch software misses new streets|We need to plan around loading restrictions|My driver reached three locked shops|I have no way to group collections|Our routes overlap on the west side",
        "I put extra money into route planning software|We're paying more for a better route planner next year|I have approval to spend more on routing|I got extra money for a better route planner next year|I'm increasing what we spend on the dispatch map|We approved more funding for route calculations|We're increasing the allowance for route software|I have a bigger budget for planning delivery runs"
      ],[
        "We load in the same order every morning.|I get the route list from our carrier.",
        "I just renewed the map software at the same price.|We built our own route planner last winter.",
        "I run the same loops six days a week.|Our carrier handles every stop after collection.",
        "We ship full loads to a single destination|I get fixed stops from the customer|Our route contracts run for another year|We already have the maps included with the fleet lease|I turned down a trial of another route planner|I use standing delivery rounds|My carrier provides the route map|We ship to the same depot daily|Our drivers choose their own stops|We don't manage the final delivery|I can plan the whole run over breakfast|The current routing license includes updates|I dispatch one truck per destination|We deliver on fixed weekdays|My routes rarely change|We have one customer per load|Our clients take care of the last mile|We deliver only to our own depots|Our carriers share the same map service|The fleet now uses a free route app|I schedule only one run each day",
        "Routing gets no extra money from us|I left the route planning budget flat|We won't be spending more on route software|I left our routing budget unchanged|I haven't increased the routing allowance|We cut spending on the dispatch map"
      ]
    ],[
      [
        "I had new hires waiting a week for a scanner lesson.|My shift leads teach equipment basics on their own time.",
        "I spent three mornings showing people how to pair a reader.|We get the same setup question from every intake.",
        "I had to bring drivers back in to practice dock scans.|My new dispatchers need time on the training console.",
        "Our new hires need more time with the readers|I lost a morning to a simple setup mistake|We have new equipment arriving before peak season|I want a practice unit at each depot|Our weekend team missed the last training day|I need practice time on the new lift|My recruits learn equipment during live orders|We have no spare training scanner|Our team missed the equipment demonstration|I repeated a safety lesson for the evening crew|We have a new packing machine to teach|My trainer can only cover one shift|We booked too few practice sessions|Our equipment manuals are out of date|I want supervised practice before the peak|We lost a day to a setup mistake|My weekend supervisor needs a practice kit|I hired twelve people with no scanner experience|We switched to a different control panel|Our last class had twice as many people as seats",
        "I added money for practical equipment lessons|We're funding extra training sessions next year|I've set aside more for equipment classes|We raised the budget to cover a second instructor|I'm increasing the allowance for practice shifts|We're spending more on lessons for new operators|I got a bigger allowance for equipment practice"
      ],[
        "I have two shift leads who already teach every intake.|We get lessons included with each new reader.",
        "I recorded the setup lessons last winter.|We trained instructors at every warehouse this year.",
        "I can fit device practice into the regular driver meeting.|Our vendor covers training under the lease.",
        "I pair each recruit with a veteran for a week|Our lease includes two days with an instructor|We finished the equipment course in March|My team learns from the shift supervisor|We have free lessons with the lease|I can fit practice into existing hours|Our training room still has spare capacity|The vendor trains my staff for free|We already have a practice station|I can cover induction in one shift|Our new hires arrive with equipment experience|My team finished the refresher course|I have spare seats in the existing class|We teach each tool at handover|Our trainer can take another group|I recorded a tutorial last year|Our contract covers equipment lessons|We have a trained deputy on every shift",
        "I left training funds unchanged|We won't increase the equipment training budget|I've cut next year's training budget|There's no new money for training|I won't be raising the training allowance|Equipment classes get the same budget next year"
      ]
    ],[
      [
        "I ran out of space after we underestimated the holiday rush.|We booked twice as many temps as we needed.",
        "I still merge six files to estimate next week's orders.|We need a forecast that catches seasonal swings sooner.",
        "I hired spare trucks for a rush that never came.|We ran short of trailers twice in July.|I need a better idea of next month's loads.",
        "We missed a spike in orders before a long weekend|I had empty bays for most of the summer|Our order estimates still come in too late|I need a better read on next quarter's volume|We booked capacity for the wrong week|We ordered too much for the spring rush|My forecast missed the winter peak|I booked labor for the wrong month|Our last demand estimate was double the orders|We had empty trailers at closing|I lost space to unsold stock|Our planners missed the holiday spike|We ran out of bins in August|I need an earlier estimate of returns|My staff schedule depends on a rough guess|We paid for unnecessary overflow space",
        "I've budgeted more for demand forecasts|We added money for a forecasting tool next year|I got extra money to improve the demand model|Forecasting gets a larger share and more cash|I'm increasing the budget for predicting order volumes|We're spending more on order forecasts|I raised the budget for forecasting next year's demand"
      ],[
        "I get firm orders before I need to book labor.|We have a reliable seasonal calendar already.",
        "Our current forecast runs on a machine we own.|I can still use last year's demand model.",
        "My largest customers give me a month of notice.|We book trucks against confirmed orders.",
        "My order book is firm six weeks ahead|We get accurate estimates from the customer|I can use the current forecasts another year|Our volumes barely change from month to month|I can plan from the orders already booked|Our demand schedule is fixed|I receive orders a month ahead|We sell under annual contracts|My clients provide reliable forecasts|I can predict volume from reservations|We order only against signed contracts|Our forecasts have been accurate all year|I share a planning service with purchasing|We already get a weekly demand file|My supplier gives me a rolling estimate|Our deliveries follow a fixed calendar",
        "I'm holding the forecast budget steady|We aren't spending more on demand planning|I cut next year's forecast budget|There's no increase for forecasts in our plan|I won't add money for demand forecasts|We're keeping the same forecasting allowance"
      ]
    ]
  ]
}

// Each plan joins an explicit answer to a reason from the speaker's role.
// Outcomes describe the purchase or total budget, independently of feature preferences.

// The last two studies with six themes each have an additional decision bank.
words.pricing.push([
  ["I copy my bid total to a costing sheet|I need formulas to survive a bid export",
   "I retype the materials list for my foreman|My crew works from a printed cost sheet",
   "I need the bid numbers for monthly cost meetings|I lose the project codes on export",
   "I spotted a missing zero after copying the bid|We have to submit a spreadsheet|I still type every price twice|We spend hours matching cost codes|Our client rejects a locked bid file|I need editable quantities for purchasing|My supplier wants a worksheet by floor|I want separate columns for tax|We need an import for our accounts|I want a sheet with allowances split out|I caught a mistake moving the totals|Our estimator copies hundreds of lines|I have to rebuild subtotals after every bid|We compare tenders in a workbook|My bid has to match the client's columns|We hand key the tender summary|I export unit rates for the buyer|Our cost sheet loses the decimal places|I need live formulas in the export|We need the bid in three formats",
   "I'd pay for a spreadsheet export|I could justify an export fee|A clean bid export is worth extra|We'd pay more for editable files|I'd buy a better bid export|I'd pay extra for intact formulas"],
  ["I submit every bid as a signed page|Our estimating package exports bids already",
   "I only need the final price on site|We work off printed bid pages",
   "I send the owner a fixed price|Our contract prohibits editable price sheets",
   "Our accountant handles all exports|I type one total per job|I never use a spreadsheet for bids|We tender through a portal|I send bids as pictures|I don't share the cost breakdown|Our client supplies the export tool|I use the built in price sheet|We only quote by the hour|I rarely have more than three items|We can copy the bid table directly|I save a single price per room|My system already reads the bid|I can paste the final sum directly|Our client accepts a fixed document|I provide a signed proposal only|We export prices through accounting|My office already has a bid converter|I never share the bid workbook",
   "I wouldn't buy an export tool|I'd pass on paid exports|I'd skip the spreadsheet fee|Bid exports aren't worth extra|I'd leave exports off the bill"]
])
words.budget.push([
  ["I had two trucks at one door again|I keep a paper diary of bay times",
   "Our booking screen crashes at noon|I need a link between bookings and dispatch",
   "I paid for drivers to wait outside|Our drivers queue for a free bay",
   "I lost a slot to a duplicate booking|Our receiving calendar misses late arrivals|I found three loads booked at nine|We need timed unloading slots|I still book a door by phone|We opened a second yard|Our haulers want to book online|My gate clerk keeps two arrival lists|I have to move bookings by hand|My dock schedule fills up on Mondays|We missed a collection at lunch|I lost a morning sorting arrival times|I need a booking screen in the yard|We had a queue on the access road|I need the gate to see cancellations|Our booking board runs out of space|I had two drivers claim the same appointment|We still schedule unloading with sticky notes|Our inbound calendar doesn't cover weekends|My staff spend hours moving dock appointments|I need carriers to reserve a bay remotely|We still print each arrival list",
   "We're spending more on dock bookings|I raised the booking budget|We've added funds for bay scheduling|I got more for the booking system|We approved extra money for dock software"],
  ["We already assign a bay per supplier|My dock team can handle bookings by radio",
   "I just renewed our booking license|Our dock calendar runs on the existing server",
   "My drivers have standing appointments|Our haulers set the unloading times",
   "We book only one delivery a day|Our dock is quiet after lunch|I prefer a paper slot list|We have a spare door for overflow|My customers collect on fixed days|We get booking software with the lease|I take arrivals in order|We don't take outside bookings|My depot has one regular carrier|I can book through our dispatch app|Our calendar has empty slots every day|I get few requests to change times|We filled the last booking vacancy|I have an empty bay most mornings|Our carrier handles its own bookings|We unload by arrival time|My dock has assigned delivery days|The calendar is included in our software|We receive only scheduled transfers",
   "Dock booking funds stay flat|I cut the booking budget|We won't spend more on dock scheduling|I kept the same slot booking allowance|Bay scheduling gets no extra funds"]
])

const plans={
  renewal:{
    yes:"We're renewing this year|I've signed off on another year of scheduling software|We will renew the scheduling contract this year|We've agreed to renew for another year|I've given this year's renewal the go ahead|We're keeping the subscription for another year|We decided to renew this year|We've committed to another year with this scheduler",
    no:"We won't renew this year|We've decided against another year with this scheduler|We're not renewing the scheduling contract this year|We will not renew this subscription when it expires this year|I've declined this year's renewal|We aren't renewing for another year|We voted against renewing the subscription this year",
    unsure:"We haven't decided whether to renew this year|We haven't settled this year's renewal|I'm still unsure about renewing this year|We're still weighing another year with this scheduler|Our decision on renewing this year is on hold|I'm undecided about renewing the subscription",
    reasons:[
      [
        "we need the autumn rota in one place|my weekend coordinators asked to keep it|I've already scheduled the next busy season in it|we need the same system at both sites|I can cover the desk on my own with it|our casual staff rely on the weekly schedule",
        "our parent company chose a different roster|I have to use the new staff portal|the software allowance was cut|I can't get coverage from the vendor on Sundays|the new roster contract includes its own software|we are combining our scheduling desks",
        "I need the holiday staffing figures|we're waiting for the new shift rules|I haven't seen the winter rota yet|my team is still trying a second scheduler|we don't know how many sites I'll cover"
      ],[
        "I have the annual fee in this year's accounts|the payroll office needs continuity through year end|our pay clerks asked to stay on this system|I got the annual price held flat|we can cover the fee from the payroll budget|I want one record for the full tax year",
        "the new minimum fee exceeds my budget|we signed a payroll package that includes scheduling|I couldn't get approval for the annual charge|the finance committee cut the subscription line|we have to move to the group payroll platform|I need a vendor that invoices us monthly",
        "I'm waiting for a revised invoice|we haven't closed the payroll budget|I still need the cost per active worker|we haven't agreed the annual cap|I need a ruling on the new payment terms"
      ],[
        "our branch leads voted to keep it|I want the same roster at every location|our busiest branch needs it over the holidays|we have a new branch coming onto the system|I have approval to keep the current branch setup|my deputies want the same tools next season",
        "our branch is merging with the regional office|I have to follow the new owner's choice|we're moving all branches to a different system|the branch budget no longer covers it|our new operator supplies the roster|we lost the branch vote on the subscription",
        "I'm waiting for a branch vote|we're reviewing the cost of opening another branch|I need the regional director's answer|we haven't agreed staffing levels|we still have a trial running at one site"
      ]
    ]
  },
  pricing:{
    yes:"We're buying the higher tier this year|I've approved the upgrade for this year|We will move up a tier this year|We've committed to buying the premium plan this year|We're upgrading our subscription this year|I've budgeted for the higher tier and we're buying it this year|We decided to upgrade this year",
    no:"We're not buying the higher tier this year|We won't upgrade our plan this year|I've declined the premium tier for this year|We're staying on the basic tier this year|We decided against upgrading this year|We will not move up a tier this year|We aren't paying for a higher tier this year",
    unsure:"We're undecided about buying the higher tier this year|I'm still unsure about upgrading this year|We haven't decided whether to upgrade this year|Our decision on the higher tier is on hold|We're still weighing the premium tier for this year|I don't know yet if we'll upgrade this year",
    reasons:[
      [
        "I need more seats for the bid desk|we have twice the usual tenders coming in|I have room for it in the estimating budget|we landed the school contract|my junior estimators need their own accounts|our next bid requires the full drawing package",
        "I have just one estimator on staff|our bid volume dropped this quarter|I can't justify the minimum seat count|we're losing the estimating allowance|the tender desk already has another license|I only have two bids left this year",
        "we're waiting on a tender result|I need a firm seat price|the new estimator hasn't started|I want to cost one more bid in the trial|we don't know next quarter's bid volume"
      ],[
        "we're opening two more sites|my crew needs a license in each trailer|we have the full site allowance approved|our next site requires digital plans|I need our supervisors working from the same set|we're staffing a second shift on site",
        "we're down to one active site|the site office has already spent its allowance|our main contractor supplies the software|I'm closing the last site in November|my crew only needs the basic seats|the higher tier costs more than my site allowance",
        "I need the next site start date|we're waiting for the crew list|I want to finish the trial on site|the site budget is still open|we haven't picked the tablets for the new crew"
      ],[
        "the owner signed the software allowance|our next job requires the full package|I have to coordinate three projects at once|we've won a contract with stricter drawing controls|we can spread the cost across two jobs|I have approval from all the project leads",
        "the client won't cover the extra fee|we're finishing the project early|I can't put another license on this contract|the owner supplies a different system|our largest job was postponed|the current project budget is closed",
        "we're waiting on a change order|I need the owner's approval|we haven't settled the new project budget|the contract award was delayed|I still need a price for all three jobs"
      ]
    ]
  },
  switching:{
    yes:"We're switching payment providers within the next 12 months|We've agreed to change providers in the next year|We will move to a different card processor within a year|We've scheduled a switch to another provider within 12 months|We're changing payment providers in the coming year|I've approved a switch to another processor within the next 12 months|We've committed to switching providers within a year",
    no:"We won't switch payment providers in the next 12 months|We're staying with our processor for the next year|We will not change providers within the next year|We're keeping our payment provider for another 12 months|We've decided against switching processors in the coming year|We aren't moving to a new provider in the next 12 months|We won't replace our card processor this coming year",
    unsure:"We haven't decided whether to switch providers in the next 12 months|We're undecided about changing processors in the coming year|I'm still unsure about switching providers within a year|Our decision on switching in the next 12 months is on hold|We don't know yet if we'll switch processors within a year",
    reasons:[
      [
        "I secured funding for the move|we have a signed offer from the bank|our board approved the new contract|I can line up the move with the financial year|we negotiated an early release|I have the new agreement on my desk",
        "we're locked into the current contract|I can't justify the exit charge|our board rejected the transition budget|we extended the agreement last month|I have no funds for a conversion|we need another year to recover our setup costs",
        "I need a final price from the bank|we haven't settled the exit fee|I'm waiting on a board vote|we're still checking the new contract|I need another month of statements"
      ],[
        "our integration tests passed|I have an installation window booked|we finished the pilot on two lanes|I have a team assigned to the migration|our new terminals are ready for rollout|we completed the trial at the test store",
        "my team is busy replacing the tills|we have a freeze on checkout changes|I can't spare the engineers for a migration|our replacement failed a load test|we still have old readers to retire|I have another year of work on the store network",
        "we're still testing the backup connection|I need to see the load test results|our pilot hasn't finished|we haven't checked the new readers|I need a date for the network upgrade"
      ],[
        "we've set aside training days for every store|I have the rollout dates for each branch|our regional leads approved the handover|we can fit the move between sales|we've booked the installers for January|I have a new checkout team ready",
        "I can't pull cashiers off the floor for training|we're busy opening new branches|the store managers voted to wait|we extended the terminal leases|our remodel takes priority|I have no spare shifts for a rollout",
        "we're waiting on the store managers|I need a training schedule first|we haven't chosen a pilot store|I can't confirm the installation dates|we need to see the holiday staffing plan"
      ]
    ]
  },
  budget:{
    yes:"We're raising our total technology budget next year|Our overall technology spending will rise next year|We've approved a larger technology budget for next year|We'll spend more on technology overall next year|Our total technology budget is going up next year|I've signed off on a net increase in technology spending next year|We're increasing total spending on technology next year",
    no:"We're holding total technology spending flat next year|Our overall technology budget won't rise next year|We aren't increasing total technology spending next year|We're keeping the same technology budget next year|We'll cut total technology spending next year|There will be no increase in our total technology budget next year|We're not raising the overall technology budget next year",
    unsure:"We haven't settled next year's total technology budget|I'm unsure whether our total technology spending will rise next year|We don't know if the overall technology budget will grow next year|We're undecided about increasing total technology spending next year|We haven't decided whether to raise total technology spending next year",
    reasons:[
      [
        "we're opening another warehouse|I have a new receiving floor to equip|we're adding a night shift|I got funding for the overflow building|we're fitting out a second loading area|we're expanding the pick line",
        "I have to find savings on the packing line|we've retired the old stock system|we're dropping the rental terminals|I can shift money out of printing|we closed the temporary shed|we're sharing equipment across shifts",
        "we don't know the size of the new depot|I need next year's volume estimate|we're waiting for the warehouse lease|we haven't agreed on a second shift|I still need the expansion figures"
      ],[
        "we're adding a backup server room|I have new compliance work to fund|we need more storage for the warehouse records|I have approval to expand the systems team|we're replacing the central stock system|our service contracts cost more",
        "we're retiring a costly database license|I can cancel two old service contracts|we moved maintenance in house|I cut the storage bill|we combined our support contracts|we retired the old server lease",
        "I'm waiting on support prices|we haven't finished the systems audit|I need the new storage quote|we're reviewing our equipment leases|I haven't seen the service contract yet"
      ],[
        "we're adding vehicles to the fleet|I need another dispatch station|our carrier needs a new data feed|we opened another transport yard|we have more drivers to equip|I have approval for a new fleet system",
        "we dropped a fleet subscription|I can use savings from the old dispatch contract|we're retiring the leased cab units|we now share a dispatch office|I negotiated a cheaper data plan|we're giving up the second yard lease",
        "I'm waiting for the fleet order|we don't know the new delivery area|I still need the carrier's price|we haven't set the driver allowance|we're reviewing the fleet contract"
      ]
    ]
  }
}

// Kept outside the served data. D8 and D9 can inspect the role of each clause.
export const sentenceRoles=new Map()
const uncap=s=>/^(I\b|I')/.test(s)?s:s[0].toLowerCase()+s.slice(1)
const list=line=>line.split('|').map(s=>s.replace(/\.$/,''))
const frequency=(map,key)=>map.get(key)??0
const mark=(map,key)=>map.set(key,frequency(map,key)+1)



// A positive reason is one consideration. Only the separate plan states
// what the buyer actually decided. This matters especially for nonrenewals.
const topics={
  renewal:[
    'Shift coverage|The relief list|The vacancy board|The cover alerts',
    'The payroll link|The hours export|The payroll sync|The pay connection',
    'The swap tool|The trade screen|Trading shifts|The swap process',
    'The leave calendar|The vacation view|Time off tracking|The holiday planner',
    'Simple training|The short learning curve|Easy onboarding|The training time'
  ],
  pricing:[
    'an automatic count|a quantity check|a total from the plans|a count by sheet',
    'offline drawings|plans on my device|access without a signal|a local set of plans',
    'a revision check|a drawing comparison|a change overlay|a view of both versions',
    'a photo log|a picture archive|dated photos|a site album',
    'guest seats|outside accounts|subcontractor access|guest links',
    'a bid export|a spreadsheet file|editable totals|a worksheet export'
  ],
  switching:[
    'processing fees|card charges|the cost per sale|the monthly card bill',
    'checkout reliability|service interruptions|card outages|payment delays at the till',
    'service quality|the help desk|support hours|the time it takes to get help',
    'deposit timing|the wait for funds|settlement speed|the payout schedule',
    'refunds|the returns process|credit handling|the work of reversing sales'
  ],
  budget:[
    'scanners|barcode equipment|handheld readers|scanning',
    'wireless coverage|the warehouse network|wireless equipment|access points',
    'route planning|dispatch software|routing tools|delivery planning',
    'equipment training|practice time|staff instruction|equipment lessons',
    'demand forecasts|order estimates|forecasting|demand planning',
    'dock scheduling|bay reservations|dock bookings|arrival planning'
  ]
}
const positions={
  renewal:[
    '$ counted in favor of renewal|$ strengthened the case for renewal|$ made a stronger case for renewal|I saw a reason to renew in $|$ helped make the case for staying|$ went on my list of reasons to renew|I argued for renewal on the strength of $|$ weighed in favor of keeping the subscription|$ helped me argue for renewal|$ made staying more attractive|I counted $ as a reason to renew|I put $ on the plus side at renewal',
    '$ had no bearing on renewal|$ played no part in my renewal vote|I saw no reason to renew for $|I left $ out of the renewal discussion|$ made no difference at renewal|I gave $ no weight at renewal'
  ],
  pricing:[
    "I'd pay extra for $|I'd spend more for $|I'd cover the fee for $|I could justify paying for $|I'd pay a premium for $|I'd budget extra for $|I see value in paying for $|I'd accept a higher price for $|I'd put money toward $|I'd pay a little more for $|I'd pay separately for $",
    "I wouldn't pay for $|I'd skip the fee for $|I can't justify extra spending on $|I'd pass on paying for $|I see no need to buy $|I wouldn't budget extra for $"
  ],
  switching:[
    "I see a reason to switch in $|I'd consider a switch over $|I put $ on my list of reasons to switch|I'd weigh $ in favor of switching|I can justify a move over $|I see a case for changing providers over $|I might switch over $|I'd consider changing providers over $|I see grounds for a switch in $|I cited $ as a reason to switch",
    "I wouldn't switch over $|I'd rule out a switch over $|I see no reason to move over $|I wouldn't leave over $|I see no case for switching over $|I wouldn't change providers over $"
  ],
  budget:[
    "We're spending more on $|I raised the budget for $|We've set aside more for $|I have extra money for $|I increased funding for $|We're putting more into $|I secured extra funds for $|I added money for $|We're increasing our spending on $|I've budgeted more for $|I got a bigger allowance for $|We're adding funds for $",
    "We're holding spending flat on $|I left the budget unchanged for $|We won't spend more on $|I kept the same allowance for $|I ruled out extra money for $|We have no new funds for $"
  ]
}
function decisionPool(id,t,side) {
  return list(topics[id][t]).flatMap(topic=>list(positions[id][side]).map(frame=>
    frame.replace('$',frame.startsWith('$')?topic:uncap(topic))))
}

function writeInterviews(spec,study) {
  const usage=new Map(),last=new Map(),complete=new Set()
  const subjects=plans[spec.id]
  const pool=words[spec.id].map(pair=>pair.map(group=>group.map(list)))
  // Balance use of observations and decision clauses independently. Give
  // priority to recent interviews so the opening list has distinct voices.
  let sequence=0
  function choose(options) {
    return shuffle(options).sort((a,b)=>{
      const weight=s=>frequency(usage,s)*4+Math.max(0,16-(sequence-(last.get(s)??-100)))
      return weight(a)-weight(b)
    })
  }
  function reserve(clauses,text) {
    if (complete.has(text)) return false
    complete.add(text)
    for (const clause of clauses) {
      mark(usage,clause)
      last.set(clause,sequence)
    }
    sequence++
    return true
  }
  function writePlan(r,role) {
    const position=values.findIndex(v=>v.id===r.outcome)
    const answers=choose(list(subjects[r.outcome]))
    const reasons=choose(list(subjects.reasons[role][position]))
    for (const answer of answers) for (const reason of reasons) {
      const lead=sequence%5<2
      const text=lead?reason[0].toUpperCase()+reason.slice(1)+', so '+uncap(answer)+'.':
        answer+' because '+reason+'.'
      if (!reserve([answer,reason],text)) continue
      sentenceRoles.set(r.id,{text,answer,reason,role:r.role,outcome:r.outcome})
      return {text}
    }
    throw Error('Expand plan choices for '+r.id)
  }
  const recent=new Map()
  function writeExcerpt(p,role,outcome) {
    const t=study.themes.findIndex(t=>t.id===p.theme)
    const side=p.stance==='for'?0:1
    const bank=pool[t][side]
    const queue=recent.get(p.theme+p.stance)??[]
    const observations=[...choose(bank[role]),...choose(bank[3])].filter(x=>frequency(usage,x)<2 && !queue.includes(x))
    const tentative=!side && outcome!=='yes' && ['renewal','switching'].includes(spec.id)
    const decisions=choose([...decisionPool(spec.id,t,side),...(tentative?[]:bank[4])])
      .filter(x=>frequency(usage,x)<2)
    for(const observation of observations) for(const choice of decisions) {
      const forms=['effect','reason','separate']
      if (/^(That|Those|The way|I'd rather|I've asked)/.test(choice)) forms.splice(1,1)
      for (const form of shuffle(forms)) {
        const decision=form==='effect'?uncap(choice):choice
        const text=form==='effect'?observation+', so '+decision+'.':
          form==='reason'?decision+' because '+uncap(observation)+'.':
          observation+'. '+decision+'.'
        const length=text.split(/\s+/).length
        if (length<12 || length>45 || complete.has(observation+'. '+choice+'.')) continue
        if (form==='separate' && (complete.has(observation+'.') || complete.has(choice+'.'))) continue
        if (!reserve([observation,choice],text)) continue
        // Do not recycle a sentence or dress the same pair in another order.
        complete.add(observation+'. '+choice+'.')
        if (form==='separate') {
          complete.add(observation+'.')
          complete.add(choice+'.')
        }
        recent.set(p.theme+p.stance,[...queue.slice(-18),observation])
        sentenceRoles.set(p.id,{observation,decision,stance:p.stance,theme:p.theme,text})
        return text
      }
    }
    throw Error('Expand excerpt choices for '+[p.id,p.theme,p.stance,observations.length,decisions.length])
  }
  for (const r of [...study.interviews].sort((a,b)=>b.week-a.week||a.id.localeCompare(b.id))) {
    const role=study.dims.role.findIndex(v=>v.id===r.role)
    r.plan=writePlan(r,role)
    for (const p of r.passages) p.text=writeExcerpt(p,role,r.outcome)
  }
}

const roots='Alderbay Birchwick Claymere Duskford Elmquay Fernwell Glenwick Heathmere Inkbarrow Junebrook Kestrelby Larchstead Mossquay Northwold Oakfinch Pinecroft Quillhaven Reedhollow Silverfen Thornbeck'.split(' ')
const places='Bend Terrace Ridge Crossing Hill Valley Strand Landing Gate Springs Fields Heights'.split(' ')
const firms=()=>shuffle(roots.flatMap(root=>places.map(p=>root+' '+p)))

// Audiences have different main reasons. Vary secondary mentions separately
// from the main reason to control the opening drift and the seventh week jump.
function schedule(index,week) {
  const rows=[]
  const remaining=shuffle([3,3,3,4,4,4])
  const extraRole=(index+week)%3
  const adjustment=week<=5?[0,1,-1,1,0][week-1]+(index===1 && week%2===1?1:0):
    [[0,1,-1],[-1,2,-1],[1,3,-1],[2,4,-1]][index][week-6]
  for (const role of [0,1,2]) {
    const main=6-role+(role===extraRole?adjustment:0)
    const assignments=shuffle([...Array(main).fill(role),...remaining.splice(0,2)])
    for (const primary of assignments) rows.push({role,yes:[primary],no:[]})
  }
  const targets=[10+index%2,8,6,4,3]
  for (let t=0;t<5;t++) targets[t]+=random(3)-1
  if (rows.length<21) targets[0]=Math.min(11,targets[0])
  // D2: stable opening, then one large change on the followed theme.
  // Renewal keeps its original weekly allocation. The other studies vary
  // both the distribution of support and the timing of the event.
  if (index===0 && week>=6) targets.splice(0,5,Math.round(rows.length*.46),[7,14,12][week-6],6,4,3)
  if (index===1) targets.splice(0,5,[13,14,13,13,14,6,7,6][week-1],8,6,5,4,3)
  if (index===2) targets.splice(0,5,[8,9,8,8,9,9,10,8][week-1],[6,7,7,6,7,8,15,13][week-1],6,5,4)
  if (index===3) targets.splice(0,5,Math.round(rows.length*.54),Math.round(rows.length*.45),
    [5,6,5,6,5,6,7,12][week-1],4,3,2)
  const focus=[1,0,1,2][index]
  const preference=[1,week%3===0?-1:0,1,week%2===0?1:-1][index]
  const order=targets.map((_,i)=>i)
  for (const t of [1,0,2,3,4,...order.slice(5)]) {
    let need=targets[t]-rows.filter(r=>r.yes.includes(t)).length
    const eligible=shuffle(rows.filter(r=>!r.yes.includes(t)))
      .sort((a,b)=>a.yes.length-b.yes.length || preference*(Number(a.role===t)-Number(b.role===t)))
    for (const r of eligible.slice(0,Math.max(0,need))) r.yes.push(t)
  }
  // Keep contrary voices in the alert week as well as week seven.
  if (week===7 || week===[7,6,7,8][index]) for (const r of shuffle(rows.filter(r=>!r.yes.includes(focus))).slice(0,2)) r.no.push(focus)
  const dissent=targets.map(()=>0)
  for (const r of rows) if (r.no.length) dissent[focus]++
  const extra=new Set(shuffle(rows.filter(r=>r.yes.length===2)).slice(0,targets.length===6?12:3))
  for (const r of shuffle(rows)) {
    if (r.no.length || (r.yes.length>1 && !extra.has(r))) continue
    const t=shuffle(order).filter(t=>!r.yes.includes(t)).sort((a,b)=>dissent[a]-dissent[b])[0]
    r.no.push(t)
    dissent[t]++
  }
  return shuffle(rows)
}

function generate(spec,index) {
  const dims={role:options(spec.roles),industry:options(spec.industries),size:options(spec.sizes)}
  const themes=spec.themes.map(([id,label,phrase])=>({id,label,phrase}))
  // Independent seed checkpoints from the original sample keep the opening
  // records stable when another study's interview writing changes.
  state=(seed+[1000869666,38147224,726538182,2291155573][index])>>>0
  const titleIndex=[0,0,0]
  const titles=spec.titles.map(list)
  const companies=firms()
  const interviews=[]
  for (const {n:week} of weeks) {
    const rows=schedule(index,week)
    for (const [j,{role,yes,no}] of rows.entries()) {
      const id=spec.code+String(interviews.length+1).padStart(3,'0')
      // The first industry has no large firms and just three small
      // firms at opening. The third industry skips a later week.
      const industry=j<6?0:j<14||week===6+index%3?1:2
      const size=industry===0?(j===0 && week<=3?0:1):random(3)
      const roll=random(100)
      const outcome=roll<spec.yesRate?'yes':roll<82?'no':'unsure'
      const passages=[...yes,...no].map((t,i)=>{
        const stance=i<yes.length?'for':'against'
        return {id:id+'abcd'[i],theme:themes[t].id,stance}
      })
      interviews.push({id,week,role:dims.role[role].id,industry:dims.industry[industry].id,
        size:dims.size[size].id,company:companies.pop()+' '+spec.business[industry],
        title:titles[role][titleIndex[role]++%titles[role].length],outcome,primary:themes[yes[0]].id,passages})
    }
  }
  const {id,pickerQuestion,title,subject,reasonFor,reasonAgainst}=spec
  const study={id,pickerQuestion,title,subject,reasonFor,reasonAgainst,weeks,startWeek:5,dims,themes,themesLabel:spec.themesLabel,
    defaultTheme:themes[[1,0,1,2][index]].id,outcome:{label:spec.outcome,values},interviews}
  // Include a filtered group eligible for a before and after comparison.
  const event=[7,6,7,8][index]
  for (const w of [event-1,event]) {
    const pool=interviews.filter(r=>r.week===w)
    const choice=pool.filter(r=>r.industry!==dims.industry[0].id || r.size!=='small')
    const sorted=choice.sort((a,b)=>Number(b.size==='mid')-Number(a.size==='mid'))
    for (const r of sorted.slice(0,12)) r.size='mid'
  }
  writeInterviews(spec,study)
  return study
}

function examples(s) {
  const all=s.interviews
  const opening=all.filter(r=>r.week<=s.startWeek)
  const during=n=>all.filter(r=>r.week===n)
  const has=(r,t,stance)=>r.passages.some(p=>p.theme===t && p.stance===stance)
  const share=(rows,t)=>Math.round(100*rows.filter(r=>has(r,t,'for')).length/rows.length)
  const top=rows=>s.themes.map(({id})=>id).sort((a,b)=>share(rows,b)-share(rows,a))[0]
  const byRole=s.dims.role.map(({id})=>{
    const rows=opening.filter(r=>r.role===id)
    return {id,rows,theme:top(rows)}
  }).filter(group=>group.rows.length>=15)
  const leads=(a,b)=>share(a.rows,a.theme)-share(b.rows,a.theme)>=20
  const [a,b]=byRole.flatMap(a=>byRole.map(b=>[a,b])).find(([a,b])=>leads(a,b)&&leads(b,a))
  const singles=Object.entries(s.dims).flatMap(([d,list])=>list.map(({id})=>({[d]:[id]})))
  const pairs=singles.flatMap((x,i)=>singles.slice(i+1).filter(y=>!(Object.keys(y)[0] in x)).map(y=>({...x,...y})))
  const matches=(rows,f)=>rows.filter(r=>Object.entries(f).every(([d,[id]])=>r[d]===id)).length
  const small=[...singles,...pairs].find(f=>[1,2,3,4].includes(matches(opening,f)))
  const empty=pairs.find(f=>!matches(all,f))
  const emptyWeek=singles.flatMap(filters=>[6,7,8].map(week=>({filters,week})))
    .find(({filters,week})=>matches(during(week-1),filters) && !matches(during(week),filters))
  const theme=s.defaultTheme
  const week=[6,7,8].find(w=>Math.abs(share(during(w),theme)-share(during(w-1),theme))>=20)
  const other=during(week).find(r=>has(r,theme,'against'))
  if (!small || !empty || !emptyWeek || !other) throw Error('Missing example for '+s.id)
  return {contrast:{roleA:a.id,roleB:b.id,themeA:a.theme,themeB:b.theme},
    small:{filters:small},empty:{filters:empty},emptyWeek,alert:{theme,week},
    contrary:{theme,interview:other.id}}
}
export const studies=specs.map(generate)
const meta={seed,label:'Sample data',
  note:'Every company, interview and number here is invented for this demonstration.',
  examples:Object.fromEntries(studies.map(s=>[s.id,examples(s)]))}
// Pack only the records. Native decoding keeps the module self contained.
const packed=gzipSync(JSON.stringify(studies),{level:9}).toString('base64')
const output=`// Generated by tools/make-data.mjs
export const meta = ${JSON.stringify(meta)}
async function unpack(encoded) {
  const bytes=Uint8Array.from(atob(encoded), c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).json()
}
export const studies=await unpack('${packed}')
`
if (import.meta.main) {
  if (Buffer.byteLength(output)>=650000) throw Error('Sample exceeds size limit')
  writeFileSync(new URL('../web/study-data.mjs',import.meta.url),output)
  console.log(Buffer.byteLength(output)+' bytes, SHA256 '+createHash('sha256').update(output).digest('hex'))
}
