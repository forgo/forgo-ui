/**
 * names.js — the icons' names, categories and words to search by. find.js reads it for you.
 * Written by scripts/build-icons.mjs from Lucide (https://lucide.dev), ISC license: LICENSE-lucide.txt
 */
export const CATEGORIES = {
  "accessibility": "Accessibility",
  "account": "Accounts & access",
  "ai": "AI",
  "animals": "Animals",
  "arrows": "Arrows",
  "buildings": "Buildings",
  "charts": "Charts",
  "communication": "Communication",
  "connectivity": "Connectivity",
  "cursors": "Cursors",
  "design": "Design",
  "development": "Coding & development",
  "devices": "Devices",
  "education": "Education",
  "emoji": "Emoji",
  "files": "File icons",
  "finance": "Finance",
  "food-beverage": "Food & beverage",
  "gaming": "Gaming",
  "home": "Home",
  "layout": "Layout",
  "letters-digits": "Letters & digits",
  "logistics": "Logistics",
  "mail": "Mail",
  "math": "Mathematics",
  "medical": "Medical",
  "multimedia": "Multimedia",
  "nature": "Nature",
  "navigation": "Navigation & places",
  "notifications": "Notifications",
  "people": "People",
  "photography": "Photography",
  "science": "Science",
  "security": "Security",
  "shapes": "Shapes",
  "shopping": "Shopping",
  "social": "Social",
  "sports": "Sports",
  "sustainability": "Sustainability",
  "text": "Text formatting",
  "time": "Time & calendar",
  "tools": "Tools",
  "transportation": "Transportation",
  "travel": "Travel",
  "weather": "Weather"
};
/* those that need no import */
export const BUILT_IN = ["alert-triangle","bold","calendar","check","check-circle","chevron-down","chevron-left","chevron-right","clock","copy","dots-vertical","file","filter","folder","help-circle","info","italic","key","mail","menu","pencil","pipette","plus","redo","search","shield","star","trash","underline","undo","upload","user","x","x-circle"];
/* name, categories, words and former names, with tabs between */
export const ROWS = `a-arrow-down	design text	alphabet,character,text,font,typography,direction,movement,vertical,downward,downwards,south,descend,page down,letter,font size,formatting,smaller	
a-arrow-up	design text	alphabet,character,text,font,typography,direction,movement,vertical,upward,upwards,north,ascend,page up,letter,font size,formatting,larger,bigger	
a-large-small	design text	alphabet,character,text,font,typography,letter,font size,formatting	
activity	account medical social	pulse,action,motion,movement,exercise,fitness,healthcare,heart rate monitor,vital signs,vitals,emergency room,er,intensive care,hospital,defibrillator,earthquake,seismic,magnitude,richter scale,aftershock,tremor,shockwave,audio,waveform,synthesizer,synthesiser,music	
ad	accessibility multimedia	alphabet,character,text,font,typography,advert,affiliate,brand,campaign,commercial,marketing,monetize,paid,partner,promo,sponsor,audio description,video description,described video,visual description	
air-vent	home	air conditioner,ac,central air,cooling,climate-control	
airplay	connectivity multimedia	stream,cast,mirroring,screen,monitor,macos,osx	
alarm-clock	devices notifications time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,morning	
alarm-clock-check	devices notifications time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,morning,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,reminder,wake-up	alarm-check
alarm-clock-minus	devices notifications time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,morning,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,reminder,unschedule	alarm-minus
alarm-clock-off	devices notifications time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,morning,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,silent,silence,disarmed,muted	
alarm-clock-plus	devices notifications time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,morning,plus,add,new,create,+,increase,increment,extra,insert,addition,added	alarm-plus
alarm-smoke	devices home travel	fire,alert,warning,detector,carbon monoxide,safety,equipment,amenities	
alert-triangle	development notifications shapes	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,linter	
align-center-horizontal	layout	center,centre,middle,items,flex,justify	
align-center-vertical	layout	center,centre,middle,items,flex,justify	
align-end-horizontal	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,items,flex,justify	
align-end-vertical	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,items,flex,justify	
align-horizontal-distribute-center	layout	center,centre,middle,items,flex,justify,space,evenly,around	
align-horizontal-distribute-end	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,items,flex,justify	
align-horizontal-distribute-start	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,items,flex,justify	
align-horizontal-justify-center	layout	center,centre,middle,items,flex,justify	
align-horizontal-justify-end	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,items,flex,justify	
align-horizontal-justify-start	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,items,flex,justify	
align-horizontal-space-around	layout	center,items,flex,justify,distribute,between	
align-horizontal-space-between	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,right,right edge,rightmost,right side,around,items,bottom,flex,justify	
align-start-horizontal	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,items,flex,justify	
align-start-vertical	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,items,flex,justify	
align-vertical-distribute-center	layout	center,centre,middle,items,flex,justify,space,evenly,around	
align-vertical-distribute-end	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,items,flex,justify	
align-vertical-distribute-start	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,items,flex,justify	
align-vertical-justify-center	layout	center,centre,middle,items,flex,justify,distribute,between	
align-vertical-justify-end	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,items,flex,justify,distribute,between	
align-vertical-justify-start	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,items,flex,justify,distribute,between	
align-vertical-space-around	layout	center,items,flex,justify,distribute,between	
align-vertical-space-between	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,bottom,bottommost,bottom edge,lower edge,lower,below,center,items,flex,justify,distribute,between	
ambulance	medical transportation	ambulance,emergency,medical,vehicle,siren,healthcare,transportation,rescue,urgent,first aid	
ampersand	development text	and,typography,operator,join,concatenate,code,&	
ampersands	development text	and,operator,then,code,&&	
amphora	food-beverage	pottery,artifact,artefact,vase,ceramics,clay,archaeology,museum,wine,oil	
anchor	text transportation	ship	
angle	design math	angle,degree,corner,geometry,measure,math,rotate,vertex,slope,protractor,measurement,dimension,arc,drafting,cad	
antenna	communication connectivity devices multimedia	signal,connection,connectivity,tv,television,broadcast,live,frequency,tune,scan,channels,aerial,receiver,transmission,transducer,terrestrial,satellite,cable	
anvil	gaming tools	metal,iron,alloy,materials,heavy,weight,blacksmith,forge,acme	
aperture	photography	camera,photo,pictures,shutter,exposure	
app-window	development layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software	
app-window-mac	development layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,preferences,macos,osx,desktop,title bar,traffic lights,close button,minimize,maximize,native app	
app-window-mac-minus	development layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,preferences,macos,osx,desktop,title bar,traffic lights,close button,minimize,maximize,native app,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,close,uninstall,collapse	
app-window-mac-plus	development layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,preferences,macos,osx,desktop,title bar,traffic lights,close button,minimize,maximize,native app,plus,add,new,create,+,increase,increment,extra,insert,addition,added,open,install,tab,expand	
app-window-mac-x	development layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,preferences,macos,osx,desktop,title bar,traffic lights,close button,minimize,maximize,native app,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,uninstall,crash,quit	
app-window-minus	design development files layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,close,uninstall,collapse	
app-window-plus	design development files layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,plus,add,new,create,+,increase,increment,extra,insert,addition,added,open,install,tab,expand	
app-window-x	design development files layout	application,app,window,gui,interface,modal,popup,menu bar,pane,executable,instance,integration,software,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,uninstall,crash,terminate	
apple	food-beverage	fruit,food,healthy,snack,nutrition,fresh,produce,grocery,organic,harvest,vitamin,red,green,juicy,sweet,tart,bite,orchard,plant,core,raw,diet	
archive	files mail	index,backup,box,storage,records	
archive-arrow-down	files mail	index,backup,box,storage,records,unarchive,email,download,save	
archive-arrow-up	files mail	index,backup,box,storage,records,unarchive	archive-restore
archive-x	files mail	index,backup,box,storage,records,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,junk	
armchair	home	sofa,furniture,leisure,lounge,loveseat,couch	
armenian-dram	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,symbol	
arrow-big-down	arrows gaming	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse	
arrow-big-down-dash	arrows files gaming	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,slow,download	
arrow-big-left	arrows gaming	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,indicate turn	
arrow-big-left-dash	arrows gaming	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,indicate turn,turn,corner	
arrow-big-right	arrows gaming	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,indicate turn	
arrow-big-right-dash	arrows gaming	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,indicate turn,turn,corner	
arrow-big-up	arrows gaming text	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,shift,keyboard,button,mac,capitalize,capitalise,forward	
arrow-big-up-dash	arrows gaming text	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,shift,keyboard,button,mac,capitalize,capitalise,forward,caps lock,capitals,faster,speed,boost	
arrow-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse	
arrow-down-0-1	arrows layout text	digit,number,numeral,numeric,numerical,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	arrow-down-01
arrow-down-1-0	arrows layout text	digit,number,numeral,numeric,numerical,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	arrow-down-10
arrow-down-a-z	arrows layout text	alphabet,character,text,font,typography,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,alphabetical	arrow-down-az
arrow-down-from-line	arrows files	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,download,expand,unfold	
arrow-down-left	arrows	direction,movement,diagonal,southwest,south-west,south west	
arrow-down-narrow-wide	arrows layout text	direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
arrow-down-right	arrows	direction,movement,diagonal,southeast,south-east,south east	
arrow-down-to-dot	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,waypoint,location,step,into	
arrow-down-to-line	arrows development files	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,import,export,save,pull,install,installation,final,ending,end,last page,latest,behind,download,git,version control,collapse,fold	
arrow-down-up	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,bidirectional,two-way,2-way,swap,switch,network,traffic,flow,mobile data,internet,move	
arrow-down-wide-narrow	arrows layout text	direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	sort-desc
arrow-down-z-a	arrows layout text	alphabet,character,text,font,typography,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,alphabetical,reverse	arrow-down-za
arrow-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,<-	
arrow-left-from-line	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,<-,expand,unfold,<-|	
arrow-left-right	arrows	direction,movement,horizontal,leftward,leftwards,west,rightward,rightwards,east,bidirectional,two-way,2-way,swap,switch,transaction,reorder,move,<-,->	
arrow-left-to-line	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,<-,initial,beginning,home,first page,earliest,collapse,fold,|<-	
arrow-right	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,->	
arrow-right-from-line	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,->,export,expand,unfold,|->	
arrow-right-left	arrows	direction,movement,horizontal,rightward,rightwards,east,leftward,leftwards,west,bidirectional,two-way,2-way,swap,switch,transaction,reorder,move,<-,->	
arrow-right-to-line	arrows development	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,->,final,ending,end,last page,latest,tab,keyboard,mac,indent,collapse,fold,->|	
arrow-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward	
arrow-up-0-1	arrows layout text	digit,number,numeral,numeric,numerical,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	arrow-up-01
arrow-up-1-0	arrows layout text	digit,number,numeral,numeric,numerical,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	arrow-up-10
arrow-up-a-z	arrows layout text	alphabet,character,text,font,typography,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,alphabetical	arrow-up-az
arrow-up-down	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,bidirectional,two-way,2-way,swap,switch,network,mobile data,internet,move	
arrow-up-from-dot	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward,step,out	
arrow-up-from-line	arrows development files	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward,upload,git,version control,push,expand,unfold	
arrow-up-left	arrows	direction,movement,diagonal,northwest,north-west,north west	
arrow-up-narrow-wide	arrows layout text	direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	sort-asc
arrow-up-right	arrows	direction,movement,diagonal,northeast,north-east,north east	
arrow-up-to-line	arrows files	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward,initial,beginning,home,first page,earliest,upload,collapse,fold	
arrow-up-wide-narrow	arrows layout text	direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
arrow-up-z-a	arrows layout text	alphabet,character,text,font,typography,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,alphabetical,reverse	arrow-up-za
arrows-from-axis-dashed-horizontal	arrows layout	dashed,dotted,broken line,expand,unfold	unfold-vertical
arrows-from-axis-dashed-vertical	arrows layout	dashed,dotted,broken line,expand,unfold	unfold-horizontal
arrows-from-axis-horizontal	arrows layout	expand,unfold	
arrows-from-axis-vertical	arrows layout	expand,unfold	
arrows-to-axis-dashed-horizontal	arrows layout	dashed,dotted,broken line,collapse,fold	fold-vertical
arrows-to-axis-dashed-vertical	arrows layout	dashed,dotted,broken line,collapse,fold	fold-horizontal
arrows-to-axis-horizontal	arrows layout	collapse,fold	
arrows-to-axis-vertical	arrows layout	collapse,fold	
arrows-up-from-line	arrows transportation	direction,movement,vertical,upward,upwards,north,ascend,page up,orientation,this way up,package,box,fragile,postage,shipping	
asterisk	development math text	symbol,mark,pointer,pencil,sign,alert,notification,indicator,symbolic,reference,times,multiply,multiplication,operator,code,glob pattern,wildcard,*,required,mandatory	
asterism	text	asterisk,fediverse,activitypub,symbol,typography,social,decentralized,federation,stars,three,ornament,punctuation,divider	
astroid	math shapes	star,math,shape,curve,sharp,four-pointed,hypocycloid,ai,artificial intelligence	
at-sign	account mail text	alphabet,character,text,font,typography,mention,at,email,message,@	
atom	science	atomic,nuclear,physics,particle,element,molecule,electricity,energy,chemistry	
audio-lines	communication multimedia	graphic equaliser,sound,noise,listen,hearing,hertz,frequency,wavelength,vibrate,sine,synthesizer,synthesiser,levels,track,music,playback,radio,broadcast,airwaves,voice,vocals,singer,song	
audio-lines-off	communication multimedia	graphic equaliser,sound,noise,listen,hearing,hertz,frequency,wavelength,vibrate,sine,synthesizer,synthesiser,levels,track,music,playback,radio,broadcast,airwaves,voice,vocals,singer,song,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,audio,mute,silence,equalizer,equaliser,waveform	
audio-lines-x	communication multimedia	graphic equaliser,sound,noise,listen,hearing,hertz,frequency,wavelength,vibrate,sine,synthesizer,synthesiser,levels,track,music,playback,radio,broadcast,airwaves,voice,vocals,singer,song,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,mute,silence,equalizer,equaliser,waveform	
audio-waveform	communication multimedia	sound,noise,listen,hearing,hertz,frequency,wavelength,vibrate,sine,synthesizer,synthesiser,levels,track,music,playback,radio,broadcast,airwaves,voice,vocals,singer,song	
avocado	food-beverage	fruit,snack,meal,lunch,ingredient,cooking,cookery,kitchen,cuisine,eating,healthy,nutrition,diet,guacamole,mexican,green,pit,seed,half,produce,vegetarian,vegan,grocery,supermarket,toast,superfood,plant based,ripe	
award	account gaming sports	achievement,badge,rosette,prize,winner,skill,skills,expertise	
axe	gaming tools	hatchet,weapon,chop,sharp,equipment,fireman,firefighter,brigade,lumberjack,woodcutter,logger,forestry	
axis-3d	design	gizmo,coordinates,model	axis-3-d
azerbaijani-manat	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,azerbaijan,azn	
baby	accessibility people	child,childproof,children	
backpack	education gaming travel	bag,hiking,travel,camping,school,childhood	
bacon	food-beverage	rashers,smoked,streaky,crispy,meat,fast food,junk food,snack,dish,restaurant,brunch,lunch,meal,savory,savoury,cookery,cooking,grilled,barbecue,barbeque,bbq,pig,pork,breakfast,cured,butcher,sandwich,protein,grocery,kitchen	
badge	account shapes social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape	
badge-check	social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,premium,vip,exclusive,pro,guarantee,warranty	verified
badge-dollar-sign	finance shopping	discount,offer,sale,voucher,tag,monetization,marketing,finance,financial,exchange,transaction,payment,usd,\$	
badge-exclamation-point	account social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,security,safety,issue	badge-alert
badge-info	accessibility account letters-digits social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,alphabet,character,text,font,typography,help	
badge-minus	social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
badge-off	account shapes social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unverified,revoked,removed	
badge-percent	finance math shopping	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,sell,selling,promotion,promo	
badge-plus	social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
badge-question-mark	accessibility social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol	badge-help
badge-x	social	seal,emblem,rosette,insignia,sticker,stamp,label,award,achievement,certification,official,status,starburst,scalloped,shape,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,lost	
baggage-claim	transportation travel	baggage,luggage,travel,cart,trolley,suitcase	
balcony	buildings home travel	accommodation,architecture,balustrade,booking,building,building management,home,home design,hotel,outdoor,patio,property,railing,real estate,terrace,veranda	
ball-wave	sports	polo,watercraft,athlete,feature,sport,ball,aquatic,swimming,pool,team,game,competition,olympic,water,match,aquatic sports,water polo,aquatics,water sports,pool sport,team sport,tournament,league	
balloon	emoji	party,festival,congratulations,celebration,decoration,colorful,floating,fun,birthday,event,entertainment	
ban	account	cancel,no,stop,forbidden,prohibited,error,incorrect,mistake,wrong,failure,circle,slash,null,void	
banana	food-beverage	fruit,food	
bandage	medical	plaster,band-aid,first aid,medical,health,wound,injury,care,treatment,healing,protection,emergency,aid,safety,patch,patient	
bangladeshi-taka	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,bdt,৳,remittance,ecommerce	
banknote	finance	currency,money,payment,bill,cash,funds,transaction,finance,salary	
banknote-arrow-down	finance	currency,money,payment,bill,cash,funds,transaction,finance,salary,direction,movement,vertical,downward,downwards,south,descend,page down,withdraw,expense,out,payout,refund,debit,spending,decrease	
banknote-arrow-up	finance	currency,money,payment,bill,cash,funds,transaction,finance,salary,direction,movement,vertical,upward,upwards,north,ascend,page up,deposit,earnings,income,in,credit,prepaid,growth,increase	
banknote-check	finance	currency,money,payment,bill,cash,funds,transaction,finance,salary,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,banknote,document,verification,found,paid	
banknote-x	finance	currency,money,payment,bill,cash,funds,transaction,finance,salary,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,rejected,declined,lost	
barcode	logistics shopping	scan,checkout,till,cart,transaction,purchase,buy,product,packaging,retail,consumer	
barrel	food-beverage	keg,drum,tank,wine,beer,oak,wood,firkin,hogshead,kilderkin,barrique,solera,aging,whiskey,brewery,distillery,winery,vineyard	
baseball	gaming sports	home run,pitcher,bat,innings,rounders,softball,diamond,catcher	
baseline	text	alphabet,character,text,font,typography,format,color	
basketball	gaming sports	bounce,hoop,netball,court,dribble,slam dunk,alley-oop,team,score,nba	
bath	home travel	amenities,services,bathroom,shower	
battery	devices	power,electricity,energy,accumulator,charge	
battery-charging	devices	power,electricity,energy,accumulator,charge	
battery-exclamation-point	devices	power,electricity,energy,accumulator,charge,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol	battery-warning
battery-full	devices	power,electricity,energy,accumulator,charge	
battery-low	devices	power,electricity,energy,accumulator,charge	
battery-medium	devices	power,electricity,energy,accumulator,charge	
battery-plus	devices	power,electricity,energy,accumulator,charge,plus,add,new,create,+,increase,increment,extra,insert,addition,added,economy,health,maximum,upgrade	
beach-ball	gaming sports travel	inflatable,summer,holiday,vacation,seaside,toys,kids,children,play,pool	
beaker	gaming science	cup,lab,chemistry,experiment,test	
bean	food-beverage	legume,soy,food,seed	
bean-off	food-beverage	legume,soy,food,seed,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,soy free,allergy,intolerance,diet	
bed	home	sleep,hotel,furniture	
bed-double	home	sleep,hotel,furniture	
bed-single	home	sleep,hotel,furniture	
beef	food-beverage	food,dish,restaurant,course,meal,meat,bbq,steak	
beef-off	food-beverage	food,dish,restaurant,course,meal,meat,bbq,steak,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,vegetarian	
beer	food-beverage	alcohol,bar,beverage,brewery,drink	
beer-off	food-beverage	alcohol,bar,beverage,brewery,drink,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
belarusian-ruble	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,byn,iso4217,fiat,localization,checkout,wallet,exchange-rate	
bell	account notifications	alarm,notification,sound,reminder	
bell-check	account notifications	alarm,notification,sound,reminder,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
bell-dot	account notifications	alarm,notification,sound,reminder,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current	
bell-electric	devices home notifications	fire alarm,flames,smoke,firefighter,fireman,department,brigade,station,emergency,alert,safety,school bell,period break,recess,doorbell,entrance,entry,ring,reception	
bell-minus	notifications	alarm,notification,sound,reminder,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,silent	
bell-off	notifications	alarm,notification,sound,reminder,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,silent	
bell-plus	notifications	alarm,notification,sound,reminder,plus,add,new,create,+,increase,increment,extra,insert,addition,added,silent	
bell-ring	notifications	alarm,notification,sound,reminder	
between-horizontal-end	design layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,insert,add,left,slot,squeeze,space,vertical,grid,table,rows,cells,excel,spreadsheet,accountancy,data,enter,entry,entries,blocks,rectangles,chevron	between-horizonal-end
between-horizontal-start	design layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,insert,add,right,slot,squeeze,space,vertical,grid,table,rows,cells,excel,spreadsheet,accountancy,data,enter,entry,entries,blocks,rectangles,chevron	between-horizonal-start
between-vertical-end	design layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,insert,add,top,slot,squeeze,space,grid,table,columns,cells,data,enter,entry,entries,blocks,rectangles,chevron	
between-vertical-start	design layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,insert,add,bottom,slot,squeeze,space,grid,table,columns,cells,data,enter,entry,entries,blocks,rectangles,chevron	
biceps-flexed	emoji sports	arm,muscle,strong,working out,athletic,toned,muscular,forelimb,curled	
big-wave	nature weather	tsunami,water,sea,ocean,surf,swell,tide,coast,flood,disaster,hazard	
binary	development text	digit,number,numeral,numeric,numerical,code,digits,computer,zero,one,boolean	
binoculars	nature navigation travel	field glasses,lorgnette,pince-nez,observation,sightseeing,nature,wildlife,birdwatching,scouting,surveillance,search,discovery,monitoring,lookout,viewpoint,travel,tourism,research	
biohazard	science	fallout,waste,biology,chemistry,chemical,element	
bird	animals	peace,freedom,wing,avian,tweet	
birdhouse	animals home nature	birdhouse,bird,garden,home,house,woodwork	
bitcoin	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,cryptocurrency,digital,blockchain,coin,market,decentralized,investment,crypto	
blend	design photography	mode,overlay,multiply,screen,opacity,transparency,alpha,filters,lenses,mixed,shades,tints,hues,saturation,brightness,overlap,colors,colours,marriage,rings,couple,connection	
blender	food-beverage home	mixer,appliances,food,liquid,juicer,vitamizer,mix,emulsify,smoothie,drink,blade,container,kitchen,milkshake,cocktail,beverage,culinary,shredder,processor,cooking,recipe,chef,restaurant	
blinds	home	shades,screen,curtain,shutter,roller blind,window,lighting,household,home	
blocks	development layout	addon,plugin,integration,extension,package,build,stack,toys,kids,children,learning,squares,corner	
bluetooth	connectivity devices	wireless	
bluetooth-connected	connectivity devices	wireless,paired	
bluetooth-off	connectivity devices	wireless,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,lost	
bluetooth-searching	connectivity devices	wireless,pairing	
bold	letters-digits text	strong,emphasis,format,alphabet,character,text,font,typography,uppercase,bold,blood type,byte,computing,b-side,bus,transit	
bolt	home tools	nut,screw,settings,preferences,configuration,controls,edit,diy,fixed,build,construction,parts	
bomb	development gaming	fatal,error,crash,blockbuster,mine,explosion,explode,explosive	
bone	animals gaming medical	health,skeleton,skull,death,pets,dog	
bone-fracture	medical	bone,fracture,injury,orthopedic,medical,anatomy,skeletal,broken,xray,trauma,health,vet,veterinary,crack,break,damage	
book	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation	
book-a	gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,alphabet,character,text,font,typography,dictionary,define,definition,thesaurus,encyclopedia,encyclopaedia,language,translate,alphabetical,a-z,ordered	
book-audio	multimedia text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,graphic equaliser,sound,noise,listen,hearing,hertz,frequency,wavelength,vibrate,sine,synthesizer,synthesiser,levels,track,music,playback,radio,broadcast,airwaves,voice,vocals,singer,song,audiobook,listening	
book-bookmark	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,dictionary,saved,later,future,reference,index,code,coding,version control,git,repository	book-marked
book-check	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,read,authored,published,informed,knowledgeable,educated,schooled,examined,tested,marked,passed,graduated,studied,learned,lesson,researched,documented,revealed,blank,plain language,true,truth,corrected	
book-copy	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,clone,duplicate,multiple,code,coding,version control,git,repository,fork,books,copies,copied,plagiarism,plagiarised,plagiarized,reading list,informed,knowledgeable,knowledgable,smart,intelligent,intellectual	
book-dashed	development text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,dashed,dotted,broken line,code,coding,version control,git,repository,template,draft,screenplay,unwritten,unpublished,untold	book-template
book-down	development	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,direction,movement,vertical,downward,downwards,south,descend,page down,code,coding,version control,git,repository,pull	
book-exclamation-point	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol	book-alert
book-headphones	multimedia text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,music,audio,sound,audiobook,listening	
book-heart	gaming social text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,favorite,favourite,like,love,save,wishlist,reaction,health,diary,romance,journal,entry,entries,personal,private,secret,crush,emotion,feminine,girls,teens,teenager,therapy,therapeutic,therapist,planner,organizer,organiser,notes,notepad,stationery,sketchbook	
book-image	multimedia photography text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,picture,photo,images,pictures,photos,album,collection,event,catalog,catalogue,brochure,browse,gallery	
book-key	development gaming security	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,code,coding,version control,git,repository,hidden,revealed	
book-lock	development gaming security	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,code,coding,version control,git,repository,secret,hidden	
book-minus	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,code,coding,version control,git,repository,censor,forbid,prohibit,ban,uneducated,re-educate,unlearn,downgrade	
book-open	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,pages,screenplay,revealed,blank,plain	
book-open-check	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,pages,screenplay,revealed,blank,plain,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,read,authored,published,informed,knowledgeable,educated,schooled,examined,tested,marked,passed,graduated,studied,learned,lesson,researched,documented,plain language,true,truth,corrected	
book-open-text	development education text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,pages,screenplay,revealed,blank,plain,text,typography,typesetting,formatting,lines,paragraph,docs,wiki,knowledge base	
book-plus	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,plus,add,new,create,+,increase,increment,extra,insert,addition,added,code,coding,version control,git,repository,read,write,publish,inform,graduate,re-educate,learn,improve,upgrade,level up	
book-search	development education gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
book-text	gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,text,typography,typesetting,formatting,lines,paragraph,docs,wiki,knowledge base	
book-type	design gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,alphabet,character,text,font,typography,thesaurus,synonym,language,translate,fonts,collection	
book-up	development	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,direction,movement,vertical,upward,upwards,north,ascend,page up,code,coding,version control,git,repository,push	
book-up-2	development	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,direction,movement,vertical,upward,upwards,north,ascend,page up,code,coding,version control,git,repository,push,force	
book-user	account communication social	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,family,friends,acquaintances,details,addresses,phone numbers,directory,listing,networking	
book-x	gaming text	reading,paperback,booklet,magazine,leaflet,pamphlet,tome,library,writing,written,writer,author,story,script,fiction,novel,information,knowledge,education,high school,university,college,academy,student,study,learning,homework,research,documentation,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,code,coding,version control,git,repository,misinformation,disinformation,misinformed,charlatan,sophistry,false,lies,untruth,propaganda,censored,forbidden,prohibited,banned,uneducated,re-education,unlearn	
bookmark	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag	
bookmark-check	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
bookmark-minus	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
bookmark-off	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unsaved,unfavorite,unmarked,unlabel,removed,unpin,unread,unclip,untag	
bookmark-plus	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
bookmark-x	account	save,favorite,favourite,mark,label,attachment,file,stick,pin,read,clip,marker,tag,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
boom-box	devices multimedia	radio,speakers,audio,music,sound,broadcast,live,frequency	
bot	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent	
bot-check	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,connected	
bot-message-square	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent	
bot-minus	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,integration,deactivate	
bot-off	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
bot-plus	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
bot-x	ai development social	robot,ai,chat,assistant,chatbot,automation,machine-learning,ai-assistant,intelligent-assistant,agent,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,disconnected,offline,integration	
bottle-wine	food-beverage	alcohol,drink,glass,goblet,chalice,vineyard,winery,red,white,rose,dry,sparkling,bar,party,nightclub,nightlife,sommelier,restaurant,dinner,meal	
bow-arrow	gaming sports	archer,archery,game,war,weapon	
bowl-chopsticks	food-beverage	food,dish,restaurant,course,meal,bowl,starter,ramen,noodles,soup,cuisine,japanese,asian food,broth,udon,soba,pho,miso,noodle soup,noodle bowl,dining,poke,culinary,asian,chinese,oriental,eastern,brunch,lunch,dinner	
bowling	gaming sports	ten-pin,10 pin,pins,ball,lane,alley,strike,spare,score,indoor	
box	development gaming math shapes	cube,package,container,storage,geometry,3d,isometric	
box-dashed	design development gaming math shapes	cube,package,container,storage,geometry,3d,isometric,dashed,dotted,broken line,augmented reality,ar,bounding box,bounds,spatial boundary,selection volume,placeholder,volume,wireframe,mesh,unrendered,3d scanning,spatial mapping,collision,hitbox,bounding volume,collision detection,selection boundary	
boxes	development gaming logistics shapes	cubes,packages,parts,group,units,collection,cluster,geometry	
boxes-linked	development logistics	network,nodes,edges,links,connections,relationships,structure,topology,cubes,package,module,dependencies,link,chain,blockchain,supply chain,integration,component,logistics,distributed,interconnected,relationship,coupling,system architecture,distributed systems,inventory	
boxing-glove	gaming sports	sports,mma,fight,combat,martial arts,training,equipment,athlete,competition,ultimate,fighting,championship,punch,hand,fist,jab,protection,padding	
braces	development files	json,code,token,curly brackets,curly braces,data,{,}	curly-braces
braces-sigma	development math science text	alphabet,character,text,font,typography,latex,math,formula,sum,expression,structure,curly braces,parse tree,syntax tree,summation notation,equation editor	
brackets	development files	code,token,array,list,square,[,]	
brain	ai medical science	medical,mind,mental,intellect,cerebral,consciousness,genius,artificial intelligence,ai,think,thought,insight,intelligent,smart,deep learning,machine learning,computing,skill,skills,expertise	
brain-circuit	ai development science	medical,mind,mental,intellect,cerebral,consciousness,genius,artificial intelligence,ai,think,thought,insight,intelligent,smart,deep learning,machine learning,computing,skill,skills,expertise	
brain-cog	ai development science	medical,mind,mental,intellect,cerebral,consciousness,genius,artificial intelligence,ai,think,thought,insight,intelligent,smart,deep learning,machine learning,computing,skill,skills,expertise,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools	
brain-off	ai development medical science	medical,mind,mental,intellect,cerebral,consciousness,genius,artificial intelligence,ai,think,thought,insight,intelligent,smart,deep learning,machine learning,computing,skill,skills,expertise,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
brick-wall	buildings home	bricks,mortar,cement,materials,construction,builder,labourer,quantity surveyor,blocks,stone	
brick-wall-fire	connectivity security	bricks,mortar,cement,materials,construction,builder,labourer,quantity surveyor,blocks,stone,firewall,security,campfire,camping,wilderness,outdoors,lit,warmth,wood,twigs,sticks	
brick-wall-shield	connectivity security	bricks,mortar,cement,materials,construction,builder,labourer,quantity surveyor,blocks,stone,shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,firewall,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout	
bridge	buildings transportation travel	overpass,cross over,traverse,viaduct,suspension,infrastructure,transportation,crossing,road,river,gate,golden,travel,landmark,route,maritime,clearance	
briefcase	travel	work,bag,baggage,folder,job,career,employment,hiring,experience	
briefcase-business	travel	work,bag,baggage,folder,job,career,employment,hiring,experience,portfolio	
briefcase-conveyor-belt	logistics travel	baggage,luggage,travel,suitcase,conveyor,carousel	
briefcase-medical	medical	doctor,medicine,first aid	
briefcase-plus	account files travel	work,bag,baggage,folder,job,career,employment,hiring,experience,plus,add,new,create,+,increase,increment,extra,insert,addition,added,briefcase,portfolio,business,professional	
bring-to-front	design layout	bring,send,move,over,forward,front,overlap,layer,order	
broccoli	food-beverage	leafy,crisp,fresh,culinary,vegetation,vegetable,food,healthy,vegan,vegetarian,nutrition,diet,plant,green,produce	
broom	gaming home tools	broomstick,brush,sweep,sweeping,floor,cleaning,housekeeping,chores,tidy,spotless,dust,debris,bristles,handle,janitor,maintenance,witch,halloween	
broom-sparkles	gaming home tools	broomstick,brush,sweep,sweeping,floor,cleaning,housekeeping,chores,tidy,spotless,dust,debris,bristles,handle,janitor,maintenance,witch,halloween,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,pristine	
brush	design text tools	clean,sweep,refactor,remove,draw,paint,color,artist	
brush-cleaning	design home tools	cleaning,utensil,housekeeping,tool,sweeping,scrubbing,hygiene,maintenance,household,cleaner,chores,equipment,sanitation,bristles,handle,home care,sanitize,purify,wash,disinfect,sterilize,scrub,polish,decontaminate,wipe,spotless,remove,empty,erase,purge,eliminate	
bubbles	home	water,cleaning,soap,bath,hygiene,freshness,wash,foam,cleanliness,shampoo,purity,splash,lightness,airy,relaxation,spa,bubbly,fluid,floating,drop	
bug	animals development	issue,error,defect,testing,troubleshoot,problem,report,debug,code,insect,beetle	
bug-off	animals development	issue,error,defect,testing,troubleshoot,problem,report,debug,code,insect,beetle,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,fixed,resolved,kill,exterminate,pest control	
bug-play	animals development	issue,error,defect,testing,troubleshoot,problem,report,debug,code,insect,beetle,start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,reproduce	
bug-stop	animals development	issue,error,defect,testing,troubleshoot,problem,report,debug,code,insect,beetle,halt,end,terminate,finish,cancel,abort,discontinue,interrupt,break,cease	
bug-x	animals development	issue,error,defect,testing,troubleshoot,problem,report,debug,code,insect,beetle,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,invalid,unresolved	
building	account buildings	organisation,organization	
building-complex	account buildings	organisation,organization,business,company,enterprise,skyscraper,city	building-2
building-complex-plus	account buildings	organisation,organization,business,company,enterprise,skyscraper,city,plus,add,new,create,+,increase,increment,extra,insert,addition,added,office,headquarters,startup,registration,onboarding,real estate,property	
bus	transportation	bus,vehicle,transport,trip,coach,road	
bus-front	transportation	bus,vehicle,transport,trip,coach,road	
cable	connectivity devices multimedia	cord,wire,connector,connection,link,signal,console,computer,equipment,electricity,energy,electronics,recharging,charger,power,supply,disconnected,unplugged,plugs,interface,input,output,audio video,av,rca,scart,tv,television,optical	
cable-car	transportation travel	ski lift,winter holiday,alpine,resort,mountains	
cake	food-beverage social	birthday,birthdate,celebration,party,surprise,gateaux,dessert,fondant,icing sugar,sweet,baking,candles,wish	
cake-slice	food-beverage social	birthday,birthdate,celebration,party,surprise,gateaux,dessert,fondant,icing sugar,sweet,baking,candles,wish	
calculator	devices education math	count,calculating machine,budget	
calendar	time	day,date,month,year,timestamp,event,birthday,birthdate	
calendar-1	time	day,date,month,year,timestamp,event,birthday,birthdate,digit,number,numeral,numeric,numerical,single,singular,once,1,first,today	
calendar-arrow-down	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
calendar-arrow-left	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,arrow,previous,past,earlier,reschedule,postpone,schedule,timeline,date picker	
calendar-arrow-right	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,arrow,next,future,upcoming,later,reschedule,postpone,defer,schedule,timeline,appointment	
calendar-arrow-up	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
calendar-check	time	day,date,month,year,timestamp,event,birthday,birthdate,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,subscribe,schedule,today	
calendar-check-2	time	day,date,month,year,timestamp,event,birthday,birthdate,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,subscribe,schedule,today	
calendar-chevrons-left	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,horizontal,leftward,leftwards,west,navigation,initial,beginning,home,first page,earliest,preceding,back,backward,backwards,prior,arrow,symbol,pointer,indicator,menu,events	
calendar-chevrons-right	time	day,date,month,year,timestamp,event,birthday,birthdate,direction,movement,horizontal,rightward,rightwards,east,navigation,final,ending,end,last page,latest,following,forward,forwards,subsequent,arrow,symbol,pointer,indicator,menu,events	
calendar-clock	time	day,date,month,year,timestamp,event,birthday,birthdate,clock,time,hour,minute,second,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history	
calendar-cog	time	day,date,month,year,timestamp,event,birthday,birthdate,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,events	
calendar-day-first	time	day,date,month,year,timestamp,event,birthday,birthdate,start,beginning,week,weekday,monday,sunday,schedule,range,period	
calendar-day-last	time	day,date,month,year,timestamp,event,birthday,birthdate,end,final,week,weekday,saturday,sunday,deadline,schedule,range,period,last day,month end,billing cycle	
calendar-days	time	day,date,month,year,timestamp,event,birthday,birthdate,week,weekly	
calendar-dot	notifications time	day,date,month,year,timestamp,event,birthday,birthdate,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,reminder,upcoming,appointment,invitation,schedule,agenda	
calendar-fold	files time	day,date,month,year,timestamp,event,birthday,birthdate,ics	
calendar-heart	time	day,date,month,year,timestamp,event,birthday,birthdate,favorite,favourite,like,love,save,wishlist,reaction,health,subscribe,valentines day	
calendar-minus	time	day,date,month,year,timestamp,event,birthday,birthdate,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
calendar-minus-2	time	day,date,month,year,timestamp,event,birthday,birthdate,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
calendar-off	time	day,date,month,year,timestamp,event,birthday,birthdate,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,off,disable,hide,restricted,turn off,block,/,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
calendar-plus	time	day,date,month,year,timestamp,event,birthday,birthdate,plus,add,new,create,+,increase,increment,extra,insert,addition,added,subscribe	
calendar-plus-2	time	day,date,month,year,timestamp,event,birthday,birthdate,plus,add,new,create,+,increase,increment,extra,insert,addition,added,subscribe	
calendar-range	time	day,date,month,year,timestamp,event,birthday,birthdate,range,period,week,weekly	
calendar-rss	communication social time	day,date,month,year,timestamp,event,birthday,birthdate,feed,subscribe,subscription,publish,publishing,schedule,events,ics,broadcast,syndication,updates,notifications,upcoming,agenda,public,live,follow,following,digest,channels	
calendar-search	time	day,date,month,year,timestamp,event,birthday,birthdate,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,events	
calendar-sync	arrows time	day,date,month,year,timestamp,event,birthday,birthdate,synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,transfer,backup,subscribe,recurring,schedule,reminder,automatic,auto	
calendar-x	time	day,date,month,year,timestamp,event,birthday,birthdate,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,busy	
calendar-x-2	time	day,date,month,year,timestamp,event,birthday,birthdate,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,busy	
calendars	time	date,month,year,event,dates,months,years,events	
camcorder	devices multimedia photography	camera,video,recording,capture,footage,film,movie,lens,equipment	
camcorder-off	devices multimedia photography	camera,video,recording,capture,footage,film,movie,lens,equipment,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
camera	communication devices photography	photography,lens,focus,capture,shot,visual,image,device,equipment,photo,webcam,video	
camera-off	communication devices photography	photography,lens,focus,capture,shot,visual,image,device,equipment,photo,webcam,video,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
can	food-beverage	food,storage,groceries,tin,metal,recyclable,container,pantry,grocery,preserved	
can-soda	food-beverage	beverage,drink,food,soda,tin,beer,alcohol,waste	
candy	food-beverage	sugar,food,sweet	
candy-cane	food-beverage	sugar,food,sweet,christmas,xmas	
candy-off	food-beverage	sugar,food,sweet,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,sugar free,allergy,intolerance,diet	
cannabis	nature	cannabis,weed,leaf	
cannabis-off	nature	cannabis,weed,leaf,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
cap	shopping sports	hat,baseball,baseball cap,snapback,trucker hat,visor,peak,brim,headwear,headgear,sports,merchandise,apparel,fashion,accessory,casual,shopping,store,clothing,clothes	
captions	accessibility multimedia	text,typography,typesetting,formatting,writing,lines,paragraph,closed captions,subtitles,subhead,transcription,transcribe,dialogue,accessibility	subtitles
captions-off	accessibility multimedia	text,typography,typesetting,formatting,writing,lines,paragraph,closed captions,subtitles,subhead,transcription,transcribe,dialogue,accessibility,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
car	transportation	vehicle,drive,trip,journey	
car-battery	devices transportation	battery,automobile,power cell,electric,power,electricity,energy,accumulator,charge,transport,vehicle,car	
car-front	transportation	vehicle,drive,trip,journey	
car-plug	transportation	vehicle,drive,trip,journey,electric,ev,hybrid,charging,charge,charger,cable,connector,power,electricity,energy	
car-taxi-front	transportation	vehicle,drive,trip,journey,cab	
car-zap	transportation	vehicle,drive,trip,journey,electric,ev,hybrid,charging,charge,battery,power,electricity,energy,sustainability	
caravan	nature transportation travel	trailer,tow,camping,campsite,mobile home,holiday,nomadic,wilderness,outdoors	
card-sim	communication connectivity devices	cellphone,smartphone,mobile,network,cellular,service,provider,signal,coverage,disk,data,format,storage,flash,digital,contacts,phone book,contractual,circuit board,chip	
carets-from-axis-dashed-horizontal	arrows design photography	dashed,dotted,broken line,triangle,expand,unfold,reflect,flip,mirror,alignment	
carets-from-axis-dashed-vertical	arrows design photography	dashed,dotted,broken line,triangle,expand,unfold,reflect,flip,mirror,alignment	
carets-from-axis-horizontal	arrows design photography	triangle,expand,unfold,reflect,flip,mirror,alignment	
carets-from-axis-vertical	arrows design photography	triangle,expand,unfold,reflect,flip,mirror,alignment	
carets-to-axis-dashed-horizontal	design photography	dashed,dotted,broken line,collapse,fold,reflect,flip,mirror,alignment	flip-horizontal-2 triangles-centerline-dashed-horizontal
carets-to-axis-dashed-vertical	design photography	dashed,dotted,broken line,collapse,fold,reflect,flip,mirror,alignment	flip-vertical-2 triangles-centerline-dashed-vertical
carets-to-axis-horizontal	arrows design photography	triangle,collapse,fold,reflect,flip,mirror,alignment	
carets-to-axis-vertical	arrows design photography	triangle,collapse,fold,reflect,flip,mirror,alignment	
carrot	food-beverage	orange,healthy,nature,fresh,root,produce,organic,nutrition,vegetable,food,eat	
carton	food-beverage	milk,dairy,beverage,drink,diet,lactose,liquid,liter,litre,pint,pints,pasteurized,skim,skimmed,container,packaging,grocery,juice,cream,cow	
carton-off	food-beverage	milk,dairy,beverage,drink,diet,lactose,liquid,liter,litre,pint,pints,pasteurized,skim,skimmed,container,packaging,grocery,juice,cream,cow,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,lactose free,non dairy,allergy,intolerance,vegan	
case-lower	development text	alphabet,character,text,font,typography,letters,characters	
case-sensitive	text	alphabet,character,text,font,typography,letters,characters	
case-upper	development text	alphabet,character,text,font,typography,letters,characters	
cassette-tape	devices multimedia	audio,music,recording,play	
cast	connectivity devices	stream,streaming,screen,display,wireless,broadcast,transmit,media,receiver,remote display,screen sharing,media streaming	
castle	buildings gaming navigation	fortress,stronghold,palace,chateau,building	
cat	animals	animal,pet,kitten,feline	
cctv	devices photography security	camera,surveillance,recording,film,videotape,crime,watching	
cctv-off	devices photography security	camera,surveillance,recording,film,videotape,crime,watching,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
certificate	files security	award,ribbon,medal,achievement,pinned,badge,recognition,laurel,commendation,diploma,official,proof,fact,verified,license,warrant,authorization,legal,ownership,credential,ssl,tls,security,trust,cybersecurity,authority,graduation,study	
chart-area	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	area-chart
chart-bar	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	bar-chart-horizontal
chart-bar-big	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	bar-chart-horizontal-big
chart-bar-decreasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending down	
chart-bar-increasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending up	
chart-bar-stacked	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,multivariate	
chart-bell-curve	charts math	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,distribution,normal distribution,gaussian,probability,frequency,density,symmetric,standard deviation	
chart-candlestick	charts finance	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,trading,trader,financial,markets,portfolio,assets,prices,value,valuation,commodities,currencies,currency,stocks,exchange,hedge fund	candlestick-chart
chart-column	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	bar-chart-3
chart-column-big	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	bar-chart-big
chart-column-decreasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending down	
chart-column-increasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending up	bar-chart-4
chart-column-stacked	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,multivariate	
chart-gantt	charts time	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,timeline,planning,projects,manage,overview,roadmap,plan,deadline,date,event,range,period,productivity,work,agile	
chart-line	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	line-chart
chart-network	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,network,nodes,edges,links,connections,relationships,structure,topology,cluster,web	
chart-no-axes-column	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	bar-chart-2
chart-no-axes-column-decreasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending down	
chart-no-axes-column-increasing	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending up	bar-chart
chart-no-axes-combined	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,trending up	
chart-no-axes-gantt	charts development time	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,timeline,planning,projects,manage,overview,roadmap,plan,deadline,date,event,range,period,productivity,work,agile,intentions,code,coding	gantt-chart
chart-pie	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	pie-chart
chart-quadrant	charts math science	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,quadrant,chart,chart-scatter,scatter plot,2x2,matrix,segmentation,correlation,comparison,risk,swot,clustering	
chart-radar	charts science shapes	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,radar,chart,shape,gem,mineral,pentagon,multidimensional,performance,comparison,profile,attributes	
chart-scatter	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	scatter-chart
chart-spline	charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,curve,continuous,smooth,polynomial,quadratic,function,interpolation	
check	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
check-check	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,received,double	
check-circle	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
check-line	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
cheese	food-beverage	swiss,holes,fondue,emmental,gouda,edam,cheddar,brie,mozzarella,feta,halloumi,gorgonzola,roquefort,camembert,dairy,snack,dish,restaurant,lunch,meal,savory,savoury,cookery,cooking,grilled	
chef-hat	food-beverage	toque blanche,culinary cap,cooking,baking,culinary,gastronomy,food,kitchen,restaurant,cuisine,catering,meal,dining,gourmet,apron,uniform,menu,toque,cook,baker,cookery,headwear,headgear,cap,kitchen staff,culinary professional,food service,hospitality	
cherry	food-beverage	fruit,food	
chess-bishop	gaming	mitre,miter,piece,board game,religion	
chess-king	gaming	ruler,crown,piece,board game,stalemate	
chess-knight	gaming	piece,horse,board game	
chess-pawn	gaming	piece,board game	
chess-queen	gaming	ruler,crown,piece,board game,stalemate	
chess-rook	gaming	castle,piece,board game	
chevron-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,slow,dropdown	
chevron-first	arrows multimedia	previous,music	
chevron-last	arrows multimedia	skip,next,music	
chevron-left	arrows math	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,less than,fewer,menu,<	
chevron-right	arrows development math	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,more than,greater,menu,code,coding,command line,terminal,prompt,shell,>	
chevron-up	arrows math	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,caret,keyboard,mac,control,ctrl,superscript,exponential,power,ahead,fast,^,dropdown	
chevrons-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,final,ending,end,last page,latest,following,forward,forwards,subsequent,backwards,reverse,slower	
chevrons-down-up	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,upward,upwards,north,ascend,page up,collapse,fold	
chevrons-down-up-offset	arrows development	direction,movement,vertical,downward,downwards,south,descend,page down,upward,upwards,north,ascend,page up,bidirectional,two-way,2-way,swap,switch,offset,stream,streaming,remote,io,input,output,transfer,balance,ups and downs,fluctuations	
chevrons-from-axis-dashed-horizontal	arrows layout	dashed,dotted,broken line,expand,unfold	
chevrons-from-axis-dashed-vertical	arrows layout	dashed,dotted,broken line,expand,unfold	
chevrons-from-axis-horizontal	arrows layout	expand,unfold	
chevrons-from-axis-vertical	arrows layout	expand,unfold	
chevrons-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,initial,beginning,home,first page,earliest,preceding,back,backward,backwards,prior,turn,corner	
chevrons-left-right	arrows	direction,movement,horizontal,leftward,leftwards,west,rightward,rightwards,east,expand,unfold	
chevrons-left-right-ellipsis	connectivity devices	direction,movement,horizontal,leftward,leftwards,west,rightward,rightwards,east,internet,network,connection,cable,lan,port,router,switch,hub,modem,web,online,networking,communication,socket,plug,slot,controller,connector,interface,console,signal,data,input,output	
chevrons-right	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,final,ending,end,last page,latest,following,forward,forwards,subsequent,turn,corner	
chevrons-right-left	arrows	direction,movement,horizontal,rightward,rightwards,east,leftward,leftwards,west,collapse,fold	
chevrons-right-left-offset	arrows connectivity development	direction,movement,horizontal,rightward,rightwards,east,leftward,leftwards,west,bidirectional,two-way,2-way,swap,switch,offset,remote,connection,session,ssh,terminal,code editor,programming	
chevrons-to-axis-dashed-horizontal	arrows layout	dashed,dotted,broken line,collapse,fold	
chevrons-to-axis-dashed-vertical	arrows layout	dashed,dotted,broken line,collapse,fold	
chevrons-to-axis-horizontal	arrows layout	collapse,fold	
chevrons-to-axis-vertical	arrows layout	collapse,fold	
chevrons-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,initial,beginning,home,first page,earliest,preceding,back,backward,backwards,prior,forward,ahead,faster,speed,boost	
chevrons-up-down	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,downward,downwards,south,descend,page down,expand,unfold	
chocolate-bar	food-beverage	candy,dessert,snack,sweet,confectionery,cocoa,treat,sugar,nibble,munch	
church	buildings navigation	temple,building	
cigarette	medical transportation travel	smoking	
cigarette-off	medical transportation travel	smoking,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,no-smoking	
cinema	multimedia	movie,theater,theatre,screen,projector,seats,film,watching,streaming,entertainment,auditorium,show times,tickets,venue	
circle	shapes	off,zero,record,shape	
circle-arrow-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,sign,button	arrow-down-circle
circle-arrow-down-left-exit	arrows	direction,movement,diagonal,southwest,south-west,south west,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-down-left-from-circle circle-arrow-out-down-left
circle-arrow-down-right-exit	arrows	direction,movement,diagonal,southeast,south-east,south east,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-down-right-from-circle circle-arrow-out-down-right
circle-arrow-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,sign,turn,button,<-	arrow-left-circle
circle-arrow-right	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,sign,turn,button,->	arrow-right-circle
circle-arrow-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward,sign,button	arrow-up-circle
circle-arrow-up-left-exit	arrows	direction,movement,diagonal,northwest,north-west,north west,out,outside,outwards,output,outgoing,export,leave,egress,exit,keyboard,button,escape	arrow-up-left-from-circle circle-arrow-out-up-left
circle-arrow-up-right-exit	arrows	direction,movement,diagonal,northeast,north-east,north east,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-up-right-from-circle circle-arrow-out-up-right
circle-bounce	design science	ball,trajectory,rebound,motion,physics,animation,easing,analytics,collision,impact,curve,arc,kinematics	
circle-check	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	check-circle-2
circle-check-big	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
circle-chevron-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,back,menu	chevron-down-circle
circle-chevron-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,less than,fewer,menu,<	chevron-left-circle
circle-chevron-right	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,back,more than,greater,menu,>	chevron-right-circle
circle-chevron-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,caret,ahead,menu,^	chevron-up-circle
circle-chevrons-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,final,ending,end,last page,latest,following,forward,forwards,subsequent,bottom,page,scroll,jump,caret,button,skip,feed,chat,pagination,fast,media	
circle-chevrons-left	arrows multimedia	direction,movement,horizontal,leftward,leftwards,west,navigation,initial,beginning,home,first page,earliest,preceding,back,backward,backwards,prior,previous,rewind,first,start,music,caret,button,pagination,skip,skip-back,seek-back,media-controls,player,playlist,track,chapter,jump,timeline,controls	
circle-chevrons-right	arrows multimedia	direction,movement,horizontal,rightward,rightwards,east,navigation,final,ending,end,last page,latest,following,forward,forwards,subsequent,next,skip,fast forward,last,music,caret,button,pagination,jump,seek,seek forward,player control,chapter,track,timeline,navigation control	
circle-chevrons-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,initial,beginning,home,first page,earliest,preceding,back,backward,backwards,prior,top,page,back to top,scroll,jump,caret,button,skip,pagination,fast,fast scroll,rewind,jump to start,floating action button,anchor,timeline	
circle-dashed	development shapes	dashed,dotted,broken line,pending,dot,progress,issue,draft,code,coding,version control	
circle-dashed-check	development notifications shapes	dashed,dotted,broken line,pending,dot,progress,issue,draft,code,coding,version control,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,changes,revision,reapproval,published,schedule,assignment,request,review	
circle-divide	math	calculate,math,÷,/	divide-circle
circle-dollar-sign	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,marketing	
circle-dollar-sign-off	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,marketing,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,remove,exit,symbol,zero,record,shape,wallet,frozen,withdrawal,limit,premium,free,no cost	
circle-dot	development shapes	pending,progress,issue,code,coding,version control,choices,multiple choice,choose,album,music,songs,format,cd,dvd,vinyl,sleeve,cover,platinum,compilation,ep,recording,playback,spin,rotate,rpm,dj	
circle-dot-dashed	development shapes	dashed,dotted,broken line,pending,progress,issue,draft,code,coding,version control	
circle-ellipsis	development layout	ellipsis,et cetera,etc,loader,loading,progress,pending,throbber,menu,options,operator,code,spread,rest,more,further,extra,overflow,dots,…,...	
circle-equal	math	calculate,shape,=	
circle-exclamation-point	notifications	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol	alert-circle circle-alert
circle-fading-arrow-up	arrows development	direction,movement,vertical,upward,upwards,north,ascend,page up,up,upgrade,improve,circle,button	
circle-fading-check	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,pending,progress,processing,verifying,loading	
circle-fading-play	multimedia social	start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,short clips,shorts,reels,stories,video,highlights,social media,content,teaser,clip,short form,vertical video	
circle-fading-plus	communication social	plus,add,new,create,+,increase,increment,extra,insert,addition,added,stories,social media,sharing,content	
circle-gauge	science sports transportation	dashboard,dial,meter,speed,pressure,measure,level	gauge-circle
circle-letter-a	letters-digits	alphabet,character,text,font,typography,uppercase,grade,rating,accessibility,blood type,audio,ampere,electricity,appearance	
circle-letter-b	letters-digits	strong,emphasis,format,alphabet,character,text,font,typography,uppercase,bold,blood type,byte,computing,b-side,bus,transit	
circle-letter-c	letters-digits text	alphabet,character,text,font,typography,uppercase,licence,license,celsius,temperature,carbon,chemistry,grade,rating	copyright
circle-letter-d	letters-digits	alphabet,character,text,font,typography,uppercase,drive,gear,diameter,measurement,vitamin,grade,rating	
circle-letter-e	letters-digits	alphabet,character,text,font,typography,uppercase,explicit,content rating,east,empty,energy,grade,rating	
circle-letter-f	letters-digits	alphabet,character,text,font,typography,uppercase,fahrenheit,temperature,female,fail,grade,rating,force,aperture,f-stop,camera	
circle-letter-g	letters-digits	alphabet,character,text,font,typography,uppercase,gravity,g-force,gram,measurement	
circle-letter-h	letters-digits	h1,html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement	
circle-letter-i	letters-digits	alphabet,character,text,font,typography,uppercase,information,help,input,current,electricity	
circle-letter-j	letters-digits	alphabet,character,text,font,typography,uppercase,joule,energy,java,javascript,code	
circle-letter-k	letters-digits	alphabet,character,text,font,typography,uppercase,thousand,kilo,kelvin,temperature,potassium,chemistry	
circle-letter-l	letters-digits	alphabet,character,text,font,typography,uppercase,learner,driver,litre,left,length,measurement	
circle-letter-m	letters-digits	alphabet,character,text,font,typography,uppercase,million,mega,metre,measurement,male,medium,size	
circle-letter-n	letters-digits	alphabet,character,text,font,typography,uppercase,north,neutral,gear,new,nitrogen,chemistry,newton,force,sample size,statistics	
circle-letter-o	letters-digits	alphabet,character,text,font,typography,uppercase,oxygen,chemistry,blood type,off,zero,marker	
circle-letter-p	letters-digits navigation transportation	alphabet,character,text,font,typography,uppercase,parking,phosphorus,chemistry,p-value,statistics,piano,soft,music,page,probability,math	parking-circle circle-parking
circle-letter-p-off	letters-digits navigation transportation	alphabet,character,text,font,typography,uppercase,parking,phosphorus,chemistry,p-value,statistics,piano,soft,music,page,probability,math,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,no parking	parking-circle-off circle-parking-off
circle-letter-q	letters-digits	alphabet,character,text,font,typography,uppercase,question,help,queue,charge,electricity,quality,rating	
circle-letter-r	letters-digits	alphabet,character,text,font,typography,uppercase,registered trademark,trademark,right,reverse,gear,resistance,electricity,radius,geometry,rating,review	
circle-letter-s	letters-digits	alphabet,character,text,font,typography,uppercase,south,small,size,second,time,sulfur,chemistry,save,siemens,electricity	
circle-letter-t	letters-digits	alphabet,character,text,font,typography,uppercase,tesla,magnetism,temperature,tonne,measurement,time	
circle-letter-u	letters-digits	alphabet,character,text,font,typography,uppercase,rack unit,server,equipment,uranium,chemistry	
circle-letter-v	letters-digits	alphabet,character,text,font,typography,uppercase,voltage,volt,electricity,volume,victory,success,vegan,vegetarian,video	
circle-letter-w	letters-digits	alphabet,character,text,font,typography,uppercase,watt,power,west,width,measurement,tungsten,chemistry,win	
circle-letter-x	letters-digits	alphabet,character,text,font,typography,uppercase,close,dismiss,multiply,math,unknown,variable,x-axis,axis,intersection,cross,chromosome	
circle-letter-y	letters-digits	alphabet,character,text,font,typography,uppercase,y-axis,axis,yes,confirm,year,time,chromosome	
circle-letter-z	letters-digits	alphabet,character,text,font,typography,uppercase,z-axis,axis,sleep,rest,impedance,electricity,atomic number,chemistry	
circle-list	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,options,bullets,unordered,items,menu,navigation,view,button	
circle-minus	math	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,decrease,calculate,line,operator,code,coding,minimum,downgrade	minus-circle
circle-off	shapes	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,diameter,zero,Ø,nothing,null,void,no,stop,error,incorrect,mistake,wrong,failure	
circle-pause	multimedia	suspend,hold,halt,wait,freeze,stop,break,interruption,music,audio	pause-circle
circle-percent	finance math shopping social	discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,verified,unverified,sticker	percent-circle
circle-person-arms-spread	accessibility people	universal access,accessibility,disability,disabled,dda,inclusive,universal,human,people	
circle-pile	shapes	off,zero,record,shape,circle-pile,circle,pile,stack,layer,structure,form,group,collection,stock,inventory,materials,warehouse	
circle-play	multimedia	start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,music	play-circle
circle-plus	development math	plus,add,new,create,+,increase,increment,extra,insert,addition,added,positive,calculate,crosshair,aim,target,scope,sight,reticule,maximum,upgrade,operator,join,concatenate,code,coding	plus-circle
circle-power	devices	on,off,device,switch,toggle,binary,boolean,reboot,restart,button,keyboard,troubleshoot	power-circle
circle-question-mark	accessibility notifications text	help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol	circle-help
circle-slash	development math	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,diameter,zero,Ø,nothing,null,void,no,stop,error,incorrect,mistake,wrong,failure,divide,division,or	
circle-slash-2	development math shapes	diameter,zero,ø,nothing,null,void,ban,math,divide,division,half,split,/,average,avg,mean,median,normal	circle-slashed
circle-small	shapes	shape,bullet,gender,genderless	
circle-small-off	development shapes	shape,bullet,gender,genderless,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,dot,point,node,breakpoint,toggle,mute,diameter	
circle-speed-lines	design	fast,quick,motion,movement,moving,velocity,animation,express,acceleration,rapid,swift,racing,momentum,motion blur	
circle-star	gaming sports	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,badge,medal,honour,decoration,order,pin,laurel,trophy,medallion,insignia,bronze,silver,gold	
circle-stop	multimedia	halt,end,terminate,finish,cancel,abort,discontinue,interrupt,break,cease,media,music	stop-circle
circle-user	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	user-circle
circle-user-round	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	user-circle-2
circle-x	math notifications	x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,incorrect,wrong,mistake,failure,linter,multiply,multiplication	
circles-small	development shapes	shape,coins,cash,money,bullet,dot,point,node,breakpoint,collection,composition,tokens,merge,group,overlap,intersection,venn,diagram,multiple	
circuit-board	development devices science	computing,electricity,electronics	
citrus	food-beverage	lemon,orange,grapefruit,fruit	
clapperboard	multimedia	movie,film,video,camera,cinema,cut,action,television,tv,show,entertainment	
clef-alto	multimedia	do,c,music,note,key,soprano,mezzo,alto,staff,pitch,baritone,major,scale	
clef-bass	multimedia	fa,f,music,note,key,baritone,staff,pitch,bass,subbass,major,scale	
clef-treble	multimedia	sol,g,music,note,key,treble,staff,pitch,violin,solfege,major,scale	
clipboard	text	copy,paste	
clipboard-check	text	copy,paste,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,copied,pasted,result,checklist	
clipboard-clock	text time	copy,paste,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,log,alarm,reminder,scheduled,time tracking,timesheets,appointment,logbook	
clipboard-copy	text	copy,paste	
clipboard-list	text	copy,paste,text,typography,typesetting,formatting,writing,lines,paragraph,tasks,checklist	
clipboard-minus	text	copy,paste,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,document,medical,report,doctor	
clipboard-paste	text	copy,paste	
clipboard-pen	text	copy,paste,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,signature	clipboard-edit
clipboard-pen-line	text	copy,paste,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,signature	clipboard-signature
clipboard-plus	medical text	copy,paste,plus,add,new,create,+,increase,increment,extra,insert,addition,added,document,medical,report,doctor	
clipboard-type	text	copy,paste,alphabet,character,text,font,typography,format	
clipboard-x	text	copy,paste,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
clock	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-1	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-10	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-11	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-12	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,noon,midnight	
clock-2	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-3	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-4	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-5	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-6	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-7	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-8	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-9	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-arrow-down	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,direction,movement,vertical,downward,downwards,south,descend,page down,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
clock-arrow-left	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,direction,movement,horizontal,leftward,leftwards,west,assign,range	
clock-arrow-right	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,direction,movement,horizontal,rightward,rightwards,east,range,unassign	
clock-arrow-up	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,direction,movement,vertical,upward,upwards,north,ascend,page up,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter	
clock-check	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
clock-exclamation-point	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,wrong	clock-alert
clock-fading	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm	
clock-plus	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
clock-x	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,alarm,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,expire,expired,expiry,expiration,timeout,timed out,invalid,session,reservation	
closed-caption	accessibility multimedia	alphabet,character,text,font,typography,tv,movie,video,closed captions,subtitles,subhead,transcription,transcribe,dialogue,accessibility	
cloud	weather	weather	
cloud-backup	arrows files	storage,memory,bytes,servers,backup,time machine,rotate,synchronize,synchronise,refresh,reconnect,transfer,data,security,upload,save,remote,safety	
cloud-check	development	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,sync,network,saved,persisted	
cloud-cog	development	cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,computing,ai,cluster,network	
cloud-download	arrows files	import,install,installation	download-cloud
cloud-drizzle	weather	weather,shower	
cloud-exclamation-point	development notifications weather	weather,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,sync,network	cloud-alert
cloud-fog	weather	weather,mist	
cloud-hail	weather	weather,rainfall	
cloud-lightning	weather	weather,bolt,thunder,thunderstorm,thunderbolt	
cloud-moon	weather	weather,night	
cloud-moon-rain	weather	weather,night,partly,rainfall	
cloud-off	connectivity weather	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,disconnect	
cloud-rain	weather	weather,rainfall	
cloud-rain-wind	weather	weather,rainfall	
cloud-snow	weather	weather,blizzard	
cloud-sun	weather	weather,partly	
cloud-sun-rain	weather	weather,partly,rainfall	
cloud-sync	arrows files	synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,transfer,backup,storage,upload,download,connection,network,data	
cloud-upload	arrows files	file,deploy,deployment	upload-cloud
cloudy	weather	weather,clouds	
clover	gaming nature	leaf,luck,plant	
club	gaming shapes	shape,suit,playing,cards	
code	development text	coding,programming,development,developer,dev,source,html,xml	
code-xml	development text	coding,programming,development,developer,dev,source,html,xml	code-2
coffee	food-beverage	drink,cup,mug,tea,cafe,hot,beverage	
cog	account	cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,computing,fixed,build,construction,parts	
coins	finance gaming	digit,number,numeral,numeric,numerical,money,cash,finance,gamble	
columns-2	design layout text	lines,list,queue,preview,panel,parallel,series,split,vertical,horizontal,half,center,middle,even,sidebar,drawer,gutter,fold,reflow,typography,pagination,pages	columns
columns-2-plus-left	design layout text	lines,list,queue,preview,panel,parallel,series,split,vertical,horizontal,half,center,middle,even,sidebar,drawer,gutter,fold,reflow,typography,pagination,pages,plus,add,new,create,+,increase,increment,extra,insert,addition,added,position,placement,left,left edge,leftmost,left side,inline,x,x-axis,settings,customize,table,grid,adjust,configuration,layout	
columns-2-plus-right	design layout text	lines,list,queue,preview,panel,parallel,series,split,vertical,horizontal,half,center,middle,even,sidebar,drawer,gutter,fold,reflow,typography,pagination,pages,plus,add,new,create,+,increase,increment,extra,insert,addition,added,position,placement,right,right edge,rightmost,right side,inline,x,x-axis,settings,customize,table,grid,adjust,configuration,layout	
columns-3	design layout text	lines,list,queue,preview,parallel,series,split,vertical,horizontal,thirds,triple,center,middle,alignment,even,sidebars,drawers,gutters,fold,reflow,typography,pagination,pages	panels-left-right
columns-3-cog	design layout	lines,list,queue,preview,parallel,series,split,vertical,horizontal,thirds,triple,center,middle,alignment,even,sidebars,drawers,gutters,fold,reflow,typography,pagination,pages,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,columns,customize,table,grid,adjust,panel,layout	columns-settings table-config
columns-4	design layout text	lines,list,queue,preview,parallel,series,split,vertical,horizontal,thirds,triple,center,middle,alignment,even,sidebars,drawers,gutters,fold,reflow,typography,pagination,pages,prison,jail,bars,sentence,police,cops,cell,crime,criminal,justice,law,enforcement,grill	
combine	development files	cubes,packages,parts,units,collection,cluster,combine,gather,merge	
command	development	keyboard,key,mac,cmd,button	
compass	navigation travel	direction,north,east,south,west,browser	
component	design development	design,element,group,module,part,symbol	
computer	development devices gaming	pc,chassis,codespaces	
concierge-bell	travel	reception,bell,porter	
cone	math shapes	conical,triangle,triangular,geometry,filter,funnel,hopper,spotlight,searchlight	
construction	development transportation	roadwork,maintenance,blockade,barricade	
contact	account communication social	user,person,family,friend,acquaintance,listing,networking	
contact-round	account communication social	user,person,family,friend,acquaintance,listing,networking	contact-2
container	development logistics transportation	storage,shipping,freight,supply chain,environment,devops,code,coding	
contrast	accessibility design photography	display,accessibility	
cookie	account food-beverage	biscuit,snack,dessert,food,sweet,bakery,consent,privacy,legal,tracking,browser,website	
cooking-pot	food-beverage home	pod,cooking,recipe,food,kitchen,chef,restaurant,dinner,lunch,breakfast,meal,eat	
copy	text	clone,duplicate,multiple	
copy-check	notifications text	clone,duplicate,multiple,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
copy-minus	text	clone,duplicate,multiple,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,collapse	
copy-plus	text	clone,duplicate,multiple,plus,add,new,create,+,increase,increment,extra,insert,addition,added,expand	
copy-slash	text	clone,duplicate,multiple,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,no,stop,error,divide,division,split,or	
copy-x	notifications text	clone,duplicate,multiple,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,multiply,multiplication	
copyleft	text	alphabet,character,text,font,typography,licence	
corner-down-left	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,horizontal,leftward,leftwards,west,arrow,return	
corner-down-right	arrows development text	direction,movement,vertical,downward,downwards,south,descend,page down,horizontal,rightward,rightwards,east,arrow,indent,tab	
corner-left-down	arrows	direction,movement,horizontal,leftward,leftwards,west,vertical,downward,downwards,south,descend,page down,arrow	
corner-left-up	arrows	direction,movement,horizontal,leftward,leftwards,west,vertical,upward,upwards,north,ascend,page up,arrow	
corner-right-down	arrows	direction,movement,horizontal,rightward,rightwards,east,vertical,downward,downwards,south,descend,page down,arrow	
corner-right-up	arrows	direction,movement,horizontal,rightward,rightwards,east,vertical,upward,upwards,north,ascend,page up,arrow	
corner-up-left	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,horizontal,leftward,leftwards,west,arrow	
corner-up-right	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,horizontal,rightward,rightwards,east,arrow	
cpu	devices	processor,cores,technology,computer,chip,circuit,memory,ram,specs,gigahertz,ghz	
cpu-ai	ai development devices	alphabet,character,text,font,typography,ai,artificial intelligence,machine learning,neural network,automation,intelligence,generative,assistant,chatbot,llm,deep learning,inference,training,mlops,model,predictive,on-device,edge,api,service,cognitive,processor,chip	
creative-commons	text	alphabet,character,text,font,typography,licence,license	
credit-card	account finance	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap	
credit-card-check	account finance shopping	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,authorized	
credit-card-minus	account finance shopping	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unlink,revoke,decline,canceled	
credit-card-plus	account finance shopping	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap,plus,add,new,create,+,increase,increment,extra,insert,addition,added,link,save,method,plastic	
credit-card-reader	finance navigation shopping	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap,terminal,kiosk,pos,point of sale	
credit-card-x	account finance shopping	bank,purchase,payment,cc,cashier,merchant,banking,wallet,checkout,billing,account,cardholder,debit,atm,cash machine,cash point,withdrawal,finance,financial,transaction,spending,budget,shopping,retail,store,mall,consumer,loyalty,points,cashback,contactless,chip,swipe,tap,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,declined,rejected,invalid	
croissant	food-beverage	bakery,cooking,food,pastry	
crop	design photography	photo,image	
cross	medical shapes	healthcare,first aid	
crosshair	photography	aim,target	
crown	gaming	diadem,tiara,circlet,corona,king,ruler,winner,favorite,favourite,premium,vip,exclusive,pro	
cuboid	math shapes	brick,block,box,3d,solid,volume,container,storage,shipping,carton,geometry,rectangular,hexahedron,butter,tofu,soap,cheese,package,parcel,crate	
cup-soda	food-beverage	beverage,cup,drink,soda,straw,water	
cupcake	food-beverage	cake,dessert,food,celebration,sweet,baking,cooking	
currency	finance	finance,money	
cylinder	design math shapes	shape,elliptical,geometry,container,storage,tin,pot	
dam	buildings navigation sustainability	electricity,energy,water	
database	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data	
database-arrow-down	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,direction,movement,vertical,downward,downwards,south,descend,page down,download,pull,downsize	
database-arrow-up	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,direction,movement,vertical,upward,upwards,north,ascend,page up,upload,push,upscale	
database-backup	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,time machine,rotate,arrow,left	
database-check	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
database-cog	development	db,settings,configuration,preferences,gear,admin,sql,storage,server,maintenance,schema,query,relational	
database-minus	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
database-plus	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,plus,add,new,create,+,increase,increment,extra,insert,addition,added,expand	
database-search	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,search,magnifier,scan,scanning,browsing,finding,find,lookup,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
database-x	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,invalid,rejected,denied,disconnect	
database-zap	development devices	storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data,flash,camera,lightning,electricity,energy,power,quick,thunder,thunderbolt,cache busting,crash	
decimals-arrow-left	arrows design math text	digit,number,numeral,numeric,numerical,direction,movement,horizontal,leftward,leftwards,west,decimal,decrease,less,fewer,precision,rounding,digits,fraction,float	
decimals-arrow-right	arrows design math text	digit,number,numeral,numeric,numerical,direction,movement,horizontal,rightward,rightwards,east,decimal,increase,more,precision,rounding,digits,fraction,float	
delete	arrows text	backspace,remove	
dessert	food-beverage	pudding,christmas,xmas,custard,iced bun,icing,fondant,cake,ice cream,gelato,sundae,scoop,dollop,sugar,food,sweet	
diagram-flow-horizontal	charts design	network,nodes,edges,links,connections,relationships,structure,topology,mind map,visualization,brainstorm,brainstorming,ideas,concepts,planning,hierarchy,branches,organization,tree,workflow,flowchart,process,process mapping,sequence	
diagram-flow-vertical	charts design development	network,nodes,edges,links,connections,relationships,structure,topology,flowchart,workflow,hierarchy,branches,tree,parent,child,process,sequence,decision tree	
diagram-sankey	charts finance science	sankey,chart,diagram,flow,change,movement,intersection,road,dataflow,streams,links,transfer,allocation,distribution,energy,resources,budget,conversion,throughput	
diameter	design math shapes tools	shape,circle,geometry,trigonometry,width,height,size,calculate,measure	
diamond	gaming shapes	square,rectangle,oblique,rhombus,shape,suit,playing,cards	
diamond-minus	design multimedia	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,keyframe,decrease,calculator,button,keyboard,line,divider,separator,horizontal rule,hr,html,markup,markdown,---,toolbar,operator,code,coding,minimum,downgrade	
diamond-percent	finance math shopping social	discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,verified,unverified,sticker	percent-diamond
diamond-plus	design multimedia	plus,add,new,create,+,increase,increment,extra,insert,addition,added,keyframe,positive,calculate,toolbar,crosshair,aim,target,scope,sight,reticule,maximum,upgrade	
dice-1	gaming	dice,random,tabletop,1,board,game	
dice-2	gaming	dice,random,tabletop,2,board,game	
dice-3	gaming	dice,random,tabletop,3,board,game	
dice-4	gaming	dice,random,tabletop,4,board,game	
dice-5	gaming	dice,random,tabletop,5,board,game	
dice-6	gaming	dice,random,tabletop,6,board,game	
dices	gaming	dice,random,tabletop,board,game	
diff	development files	patch,difference,compare,plus,minus,plus-minus,math	
disc	devices multimedia	album,music,songs,format,cd,dvd,vinyl,sleeve,cover,platinum,compilation,ep,recording,playback,spin,rotate,rpm,dj	
disc-2	devices multimedia	album,music,songs,format,cd,dvd,vinyl,sleeve,cover,platinum,compilation,ep,recording,playback,spin,rotate,rpm,dj,record	
disc-3	devices multimedia	album,music,songs,format,cd,dvd,vinyl,sleeve,cover,platinum,compilation,ep,recording,playback,spin,rotate,rpm,dj,record	
disc-album	devices multimedia	album,music,songs,format,cd,dvd,vinyl,sleeve,cover,platinum,compilation,ep,recording,playback,spin,rotate,rpm,dj	
display-port	connectivity devices multimedia	socket,plug,slot,controller,connector,interface,console,signal,audio,video,visual,av,data,input,output,cable,monitor,screen,digital display,video interface,display interface,computer display,graphics,high resolution	
divide	development math	calculate,math,division,operator,code,÷,/	
dna	medical science	gene,gmo,helix,heredity,chromosome,nucleic acid	
dna-off	food-beverage medical science	gene,gmo,helix,heredity,chromosome,nucleic acid,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,gmo free	
dock	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,desktop,applications,launch,home,menu bar,line,macos,osx	
dog	animals	animal,pet,puppy,hound,canine	
doghouse	animals buildings home	kennel,pet,shelter,canine,puppy,backyard	
dollar-sign	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
dome	buildings navigation travel	roof,cupola,rotunda,shelter,building,architecture,structure,church,christian,orthodox,byzantine,cathedral,basilica,chapel,monument,landmark,museum,observatory,heritage	
donut	food-beverage	doughnut,sprinkles,topping,fast food,junk food,snack,treat,sweet,sugar,dessert,hollow,ring	
door-closed	home security travel	entrance,entry,exit,ingress,egress,gate,gateway,emergency exit	
door-closed-cog	home security	entrance,entry,exit,ingress,egress,gate,gateway,emergency exit,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,room,access,automation	
door-closed-locked	home security travel	entrance,entry,exit,ingress,egress,gate,gateway,emergency exit,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked	
door-closed-package	home logistics shopping transportation	delivery,parcel,doorstep,shipping,drop-off,courier	
door-open	home security travel	entrance,entry,exit,ingress,egress,gate,gateway,emergency exit,quit	
door-stairwell	buildings navigation	staircase,stairway,stairs,steps,ladder,transition,access,structure,spiral,building,vertical,movement,floor,level,entrance,entry,exit,egress,route,indoor,emergency exit	
dot	shapes text	interpunct,interpoint,middot,step,punctuation,period,full stop,end,finish,final,characters,font,typography,type,center,.	
dots-vertical	layout	menu,options,spread,more,further,extra,overflow,dots,…,...,kebab,kebab menu,three dots,3 dots	
download	arrows files	import,export,save,pull,install,installation	
drafting-compass	design math tools	geometry,trigonometry,radius,diameter,circumference,calculate,measure,arc,curve,draw,sketch	
drama	multimedia	drama,masks,theater,theatre,entertainment,show	
drill	devices home tools	power,bit,head,hole,diy,toolbox,build,construction	
drone	devices transportation	quadcopter,uav,aerial,flight,flying,technology,airborne,robotics	
droplet	weather	water,weather,liquid,fluid,wet,moisture,damp,bead,globule	
droplet-off	weather	water,weather,liquid,fluid,wet,moisture,damp,bead,globule,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
droplets	weather	water,weather,liquid,fluid,wet,moisture,damp,bead,globule	
drum	multimedia	drummer,kit,sticks,instrument,beat,bang,bass,backing track,band,play,performance,concert,march,music,audio,sound,noise,loud	
drumstick	food-beverage	food,chicken,meat	
duck	animals development	waterfowl,quack,feather,swan,mallard,duvet,nature,ducky,rubber duck,wildlife,animal,bird,fowl,avian	
dumbbell	navigation sports	barbell,weight,workout,gym	
ear	accessibility medical	hearing,noise,audio,accessibility	
ear-off	accessibility medical	hearing,noise,audio,accessibility,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,hard of hearing,hearing loss,deafness,silence	
earbuds	devices	earphones,audio,sound,bluetooth,wireless,music,noise cancelling,acoustics,stereo,media,listen,pairing,hands-free,speaker,volume	
earbuds-off	devices	earphones,audio,sound,bluetooth,wireless,music,noise cancelling,acoustics,stereo,media,listen,pairing,hands-free,speaker,volume,disconnected,disabled,inactive	
earth	navigation	world,browser,language,translate,globe,www,http,https,website	globe-2
earth-lock	connectivity security	world,browser,language,translate,globe,www,http,https,website,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,vpn,network,encryption,connection	
eclipse	accessibility design science	lunar,solar,crescent moon,sun,earth,day,night,planet,space,mode,dark,light,toggle,switch,color,css,styles,display,accessibility,contrast,brightness,blend,shade	
egg	animals food-beverage	bird,chicken,nest,hatch,shell,incubate,soft boiled,hard,breakfast,brunch,morning,easter	
egg-crack	animals food-beverage	bird,chicken,nest,hatch,shell,incubate,soft boiled,hard,breakfast,brunch,morning,easter,life,chick,poultry,oval,break,fragile,damaged,broken,cooking,recipe,baking,farm,surprise,reveal,reward	
egg-fried	food-beverage	food,breakfast	
egg-off	food-beverage	bird,chicken,nest,hatch,shell,incubate,soft boiled,hard,breakfast,brunch,morning,easter,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,egg free,vegan,hatched,bad egg	
eighth-note	multimedia	audio,music,sound,note,quaver	music-2
eighth-notes	multimedia	audio,music,sound,notes,quavers	music
eject	devices files multimedia	disc,drive,dvd,blu-ray,cd,media,optical,optical drive,removable media,storage,tray,unmount,usb	
elevator	accessibility buildings home navigation transportation	direction,movement,vertical,upward,upwards,north,ascend,page up,downward,downwards,south,descend,page down,building,doors,floor,lift,lobby,shaft,transportation	
ellipse	shapes	shape,geometry,rounded,smooth,outline,form,boundary,curve,shapes,ellipse,oval	
ellipsis	development layout	et cetera,etc,loader,loading,progress,pending,throbber,menu,options,operator,code,coding,spread,rest,more,further,extra,overflow,dots,…,...,meatball menu,three dots,3 dots	more-horizontal
ellipsis-vertical	layout	menu,options,spread,more,further,extra,overflow,dots,…,...,kebab,kebab menu,three dots,3 dots	more-vertical
emirati-dirham	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,aed,arab emirates dirham,uae,United Arab Emirates,middle east,gulf,exchange rate	
engine	transportation	vehicle,power,energy,drive,repair,car,motor,mechanical,diagnostics,maintenance,warning,dashboard,parts	
equal	development math	calculate,math,operator,assignment,code,=	
equal-approximately	math	calculate,math,operator,assignment,code,=,about	
equal-approximately-not	development math science	calculate,math,operator,assignment,code,=,about,not,approximately,unequal,≇,tolerance,threshold,mismatch,comparison,assertion,variance	
equal-not	development math	calculate,math,operator,assignment,code,=,off,≠	
eraser	design education text	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,pencil,drawing,undo,trash	
ethernet-port	connectivity devices	internet,network,connection,cable,lan,port,router,switch,hub,modem,web,online,networking,communication,socket,plug,slot,controller,connector,interface,console,signal,data,input,output	
euro	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
ev-charger	navigation transportation	electric,charger,station,vehicle,fast,plug,ev,power,electricity,energy,accumulator,charge	
exclamation-mark	letters-digits notifications text	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,bang,surprise,emphasis,interjection,factorial,negation	
expand	arrows layout	expand,unfold,scale,fullscreen,maximize,minimize,contract	
external-link	arrows social text	outbound,open,share,redirect	
eye	accessibility design photography security	view,watch,see,show,expose,reveal,display,visible,visibility,vision,preview,read,eyes	
eye-closed	accessibility design photography security	view,watch,see,show,expose,reveal,display,visible,visibility,vision,preview,read,eyes,hide,conceal,mask,hidden	
eye-dashed	accessibility design photography security	view,watch,see,show,expose,reveal,display,visible,visibility,vision,preview,read,eyes,dashed,dotted,broken line,hide,conceal,mask,hidden,invisible	
eye-off	accessibility design photography security	view,watch,see,show,expose,reveal,display,visible,visibility,vision,preview,read,eyes,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,conceal,mask	
face-angry	emoji	emoji,emotion,mood,feeling,expression,reaction,anger,rage,fury,resentment,irritation,disgust	angry
face-expressionless	emoji	emoji,emotion,mood,feeling,expression,reaction,nuisance,annoyed,annoyance,frustration	annoyed
face-grinning	emoji	emoji,emotion,mood,feeling,expression,reaction,happy,happiness,good,laugh,broad smile,pleasure,good cheer,humour,funny	laugh
face-neutral	emoji	emoji,emotion,mood,feeling,expression,reaction,neutral,meh,blank stare,social masking,irritation,concern,deadpan	meh
face-slightly-frowning	emoji	emoji,emotion,mood,feeling,expression,reaction,bad,sadness,concern,disappointment	frown
face-slightly-smiling	emoji	emoji,emotion,mood,feeling,expression,reaction,smile,happy,happiness,good,positive,friendly,patronizing,passive aggressive,ironic	smile
face-slightly-smiling-plus	communication emoji social	emoji,emotion,mood,feeling,expression,reaction,smile,happy,happiness,good,positive,friendly,patronizing,passive aggressive,ironic,cubes,packages,parts,units,collection,cluster,gather,dashed,plus,add,new,create,+,increase,increment,extra,insert,addition,added,react	smile-plus
factory	buildings navigation	building,business,energy,industry,manufacture,sector	
fan	home	air,cooler,ventilation,ventilator,blower	
fast-forward	arrows multimedia	music	
faucet	food-beverage home navigation travel	tap,spigot,water,drinking,fresh,source,pipes,plumbing,plumber,sink,basin,kitchen,bathroom,washroom,fixture,valve,flow,drinkable,potable,amenities,utilities,hydration	
feather	animals nature text	quill,plume,writing,author,literature,poetry,manuscript,bird,plumage,lightweight,soft	
fence	buildings home	picket,panels,woodwork,diy,materials,suburban,garden,property,territory	
ferris-wheel	navigation travel	big wheel,daisy wheel,observation,attraction,entertainment,amusement park,theme park,funfair	
file	files	document	
file-archive	files	document,zip,package,archive	
file-axis-3d	design files	document,gizmo,coordinates,model,3d,axis	file-axis-3-d
file-badge	files	document,award,achievement,badge,rosette,prize,winner	file-badge-2
file-box	design development files	document,page,sheet,cube,box,3d,model,asset,object,geometry,mesh,ar,augmented reality,cad,design,blueprint,draft,package,scene	
file-braces	development files	document,json,code,token,curly brackets,curly braces,data,{,}	file-json
file-braces-corner	development files	document,json,code,token,curly brackets,curly braces,data,{,}	file-json-2
file-chart-column	charts files	document,diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison	file-bar-chart-2
file-chart-column-increasing	charts files	document,diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,categorical,comparison,trending up	file-bar-chart
file-chart-line	charts files	document,diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	file-line-chart
file-chart-pie	charts files	document,diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights	file-pie-chart
file-check	files	document,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
file-check-corner	files	document,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	file-check-2
file-clock	files time	document,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,log	
file-code	development files	document,coding,programming,development,developer,dev,script,gist,html,xml,property list,plist	
file-code-corner	development files	document,coding,programming,development,developer,dev,script,gist,html,xml,property list,plist,source	file-code-2
file-cog	files	document,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,executable	file-cog-2
file-database	development files	document,storage,memory,container,tin,pot,bytes,servers,sql,db,query,sqlite,mysql,backup,export,import,dump,restore,migration,schema,records,tables,snapshot,archive,server,attachment,artifact,log,relational,dataset,dbms,structured data,data source,data	
file-diff	development files	document,diff,patch	
file-digit	development files	document,digit,number,numeral,numeric,numerical	
file-down	files	document,import,export,save,pull,install,installation,direction,movement,vertical,downward,downwards,south,descend,page down,download	
file-exclamation-point	files notifications	document,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,hidden,protected	file-warning
file-headphone	files multimedia	document,music,audio,sound,headphones	file-audio file-audio-2
file-heart	files	document,favorite,favourite,like,love,save,wishlist,reaction,health,bookmark,quick link	
file-image	files photography	document,image,graphics,photo,picture	
file-input	files	document	
file-key	files security	document,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership	file-key-2
file-lock	files security	document,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked	file-lock-2
file-minus	files	document,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,discard	
file-minus-corner	files	document,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,discard	file-minus-2
file-music	files multimedia	document,audio,sound,noise,track,digital,recording,playback,piano,keyboard,keys,notes,chord,midi,octave	
file-output	files	document	
file-pen	files	document,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,signature	file-edit
file-pen-line	files	document,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,signature	file-signature
file-play	files	document,start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,movie,video,film	file-video
file-plus	files	document,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
file-plus-corner	files	document,plus,add,new,create,+,increase,increment,extra,insert,addition,added	file-plus-2
file-question-mark	files	document,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,readme,404,not found,page not found	file-question
file-scan	files	document,qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,scan,code	
file-search	files	document,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,lost,browser	
file-search-corner	files	document,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,lost,browser	file-search-2
file-signal	files multimedia	document,audio,music,volume	file-volume-2
file-sliders	development files	document,settings,filters,controls,cogged,gear,mechanical,machinery,configuration,preferences,system,admin,edit,executable	
file-spreadsheet	files	document,spreadsheet,sheet,table,csv,xls,xlsx,excel	
file-stack	development files	document,multiple,copy,documents,versions,revisions,version control,history	
file-symlink	files	document,symlink,symbolic,link	
file-terminal	development files	document,terminal,bash,script,executable	
file-text	files text	document,text,typography,typesetting,formatting,writing,lines,paragraph,data,txt,pdf,doc,docx,word,docs	
file-text-sparkles	ai files text	document,text,typography,typesetting,formatting,writing,lines,paragraph,data,txt,pdf,doc,docx,word,docs,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,summarize,enhance	
file-type	files text	document,alphabet,character,text,font,typography,type	
file-type-corner	files text	document,alphabet,character,text,font,typography,type	file-type-2
file-up	files	document,direction,movement,vertical,upward,upwards,north,ascend,page up,upload,import,export	
file-user	account files	document,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,personal information,listing,networking,cover letter,resume,cv,curriculum vitae,application form	
file-video-camera	files multimedia	document,camera,movie,film,recording,motion picture,camcorder,reel,video	file-video-2
file-volume	files multimedia	document,music,sound,mute,speaker,audio,volume	
file-x	files	document,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,lost,404,not found,page not found	
file-x-corner	files	document,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,lost,404,not found,page not found	file-x-2
files	files	multiple,copy,documents	
film	multimedia photography	movie,video,reel,camera,cinema,entertainment	
filter	layout	filter,hopper	
fingerprint-pattern	account security	2fa,authentication,biometric,identity,security	fingerprint
fire-extinguisher	home tools	flames,smoke,foam,water,spray,hose,firefighter,fireman,department,brigade,station,emergency,suppress,compressed,tank,cylinder,safety,equipment,amenities	
fish	animals food-beverage	dish,restaurant,course,meal,seafood,pet,sea,marine	
fish-off	animals food-beverage	dish,restaurant,course,meal,seafood,pet,sea,marine,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,food,animal,allergy,intolerance,diet	
fish-symbol	animals food-beverage	dish,restaurant,course,meal,seafood,pet,sea,marine	
fishing-hook	sports travel	sea,boating,angler,bait,reel,tackle,marine,outdoors,fish,fishing,hook,sports,travel	
fishing-rod	sports travel	fishing,rod,hobby,equipment,reel	
flag	account social	report,marker,notification,warning,milestone,goal,notice,signal,attention,banner	
flag-off	account social	report,marker,notification,warning,milestone,goal,notice,signal,attention,banner,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unflag,unmark	
flag-triangle-left	development navigation	direction,movement,horizontal,leftward,leftwards,west,report,timeline,marker,pin	
flag-triangle-right	development navigation	direction,movement,horizontal,rightward,rightwards,east,report,timeline,marker,pin	
flame	gaming social weather	heat,burn,light,glow,ignite,passion,ember,fire,lit,burning,spark,embers,smoke,firefighter,fireman,department,brigade,station,emergency	
flame-kindling	nature	campfire,camping,wilderness,outdoors,lit,warmth,wood,twigs,sticks	
flashlight	devices photography	torch,light,beam,emergency,safety,tool,bright	
flashlight-off	devices photography	torch,light,beam,emergency,safety,tool,bright,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
flask-conical	gaming science	beaker,erlenmeyer,lab,chemistry,experiment,test	
flask-conical-off	gaming science	beaker,erlenmeyer,lab,chemistry,experiment,test,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,non toxic	
flask-round	gaming science	beaker,lab,chemistry,experiment,test	
flower	nature sustainability	sustainability,nature,plant,spring	
flower-2	nature sustainability	sustainability,nature,plant,spring	
focus	photography	camera,lens,photo,dashed	
folder	files	directory	
folder-archive	files	directory,archive,zip,package	
folder-bookmark	files	directory,folder,bookmark,file,mark,storage,archive,project,favorite,favourite,save,read later	
folder-box	design development files	directory,cube,3d,model,asset,object,package,archive,isometric,cad,blueprint	
folder-check	files	directory,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
folder-clock	files time	directory,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history	
folder-closed	files	directory,closed	
folder-code	development files	directory,coding,programming,development,developer,dev,develop,software	
folder-cog	files	directory,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,control	folder-cog-2
folder-dot	development files	directory,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,root,project,pinned,cogged,gear,mechanical,machinery,configuration,controls,preferences,settings,system,admin,edit	
folder-down	files	directory,direction,movement,vertical,downward,downwards,south,descend,page down,download,import,export	
folder-git	development files	directory,root,project,git,repo	
folder-git-2	development files	directory,root,project,git,repo	
folder-heart	files	directory,favorite,favourite,like,love,save,wishlist,reaction,health,bookmark,quick link	
folder-input	files	directory,import,export	
folder-kanban	charts development files	directory,projects,manage,overview,board,tickets,issues,roadmap,plan,intentions,productivity,work,agile,code,coding,project,root	
folder-key	files security	directory,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership	
folder-lock	files security	directory,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked	
folder-minus	files	directory,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
folder-network	connectivity development files	directory,network,ftp,sftp,file transfer,file transfer protocol,shared folder,file sharing,network drive,network storage,remote,server,nas,smb,nfs	
folder-open	files	directory	
folder-open-dot	development files	directory,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,root,project,pinned	
folder-output	files	directory,import,export	
folder-pen	files	directory,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	folder-edit
folder-plus	files	directory,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
folder-plus-corner	files	directory,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
folder-root	development files	directory,root,project,git,repo	
folder-search	files	directory,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,lost,browser	
folder-search-2	files	directory,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,lost,browser	
folder-symlink	files	directory,symlink,symbolic,link	
folder-sync	files	directory,synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,transfer,backup	
folder-tree	files	directory,tree,browser	
folder-up	files	directory,direction,movement,vertical,upward,upwards,north,ascend,page up,upload,import,export	
folder-user	account files	directory,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,document,home folder,shared,access,owner	
folder-users	account files people	directory,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,shared,document,group,team,permission,access,collaboration,organization	
folder-x	files	directory,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
folders	files	multiple,copy,directories	
football	gaming sports	soccer,futbol,kick,pitch,goal,score,bounce	
football-helmet	gaming sports	american,gridiron,team,protective equipment,protection,padding,headgear,safety,concussion,nfl	
footprints	navigation	steps,walking,foot,feet,trail,shoe	
forklift	logistics transportation	machinery,industrial,warehouse,lifting,storage,equipment,heavy-duty,moving,vehicle,transport,logistics	
form	development	document,page,file,layout,paper,stub,formality,structure,template,inputs,design,components	
forward	mail	send,share,email,redirect	
frame	design photography	logo,design,tool	
fuel	navigation transportation	filling-station,gas,petrol,tank	
fullscreen	layout multimedia photography	expand,unfold,zoom,preview,focus,camera,lens,image	
funnel	layout	filter,hopper	
funnel-plus	layout	filter,hopper,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
funnel-x	layout	filter,hopper,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	filter-x
galaxy	science	astronomy,space,stars,cosmos,universe,spiral,milky way,nebula,cosmology,interstellar,celestial,constellation,stargazing,spaceflight	
gallery-horizontal	layout multimedia photography	carousel,pictures,images,scroll,swipe,album,portfolio	
gallery-horizontal-end	files layout multimedia photography	carousel,pictures,images,scroll,swipe,album,portfolio,position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,history,versions,backup,time machine	
gallery-thumbnails	layout multimedia photography	carousel,pictures,images,album,portfolio,preview	
gallery-vertical	layout multimedia photography	carousel,pictures,images,scroll,swipe,album,portfolio	
gallery-vertical-end	files layout multimedia photography	carousel,pictures,images,scroll,swipe,album,portfolio,position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,history,versions,backup,time machine	
gamepad	devices gaming	console	
gamepad-2	devices gaming	console	
gamepad-directional	devices gaming	console,direction,arrow,controller,navigation,button,move,pointer,arrowhead,game,gaming	
gap-horizontal	design layout	gap,spacing,space,between,padding,margin,horizontal,auto layout,layout,distance,frame,distribute	
gap-vertical	design layout	gap,spacing,space,between,padding,margin,vertical,auto layout,layout,distance,frame,distribute	
gauge	charts science transportation	dashboard,dial,meter,speed,pressure,measure,level	
gavel	tools	justice,law,court,judgment,legal,hands,penalty,decision,authority,hammer,mallet	
gem	finance gaming	diamond,crystal,ruby,jewellery,price,special,present,gift,ring,wedding,proposal,marriage,rubygems,premium,vip,exclusive,pro	
georgian-lari	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
germ	medical science	virus,microbe,bacterium,bacteria,germ,organism,cilia,pathogen,infection,disease,contagion,contamination,microbiology,health,medicine,biology,science,microorganism,pandemic,epidemic,outbreak,amoeba,flu,security,single cell,unicellular,vaccine,immunity,quarantine	
germ-off	medical science	virus,microbe,bacterium,bacteria,germ,organism,cilia,pathogen,infection,disease,contagion,contamination,microbiology,health,medicine,biology,science,microorganism,pandemic,epidemic,outbreak,amoeba,flu,security,single cell,unicellular,vaccine,immunity,quarantine,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
ghost	gaming	spirit,haunt,specter,apparition,wraith,shade,phantom,entity,shadow,silhouette,pac-man,spooky,halloween,haunted,invisible,hidden,empty,dead,obsolete,outdated,arcade,classic,retro,costume,sheet	
gift	gaming shopping	present,box,birthday,party	
git-branch	development	code,version control,vcs,repository	
git-branch-minus	development	code,version control,vcs,repository,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
git-branch-plus	development	code,version control,vcs,repository,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
git-commit-horizontal	development navigation	code,version control,waypoint,stop,station	git-commit
git-commit-vertical	development navigation	code,version control,waypoint,stop,station	
git-compare	development	code,version control,diff	
git-compare-arrows	development	code,version control,diff	
git-fork	development	code,version control	
git-graph	development	network,nodes,edges,links,connections,relationships,structure,topology,code,version control,commit graph,commits,gitlens	
git-merge	development	code,version control,ci/cd,cicd	
git-merge-conflict	development	code,version control,ci/cd,cicd,commits,diff,error,conflict	
git-pull-request	development	code,version control,open	
git-pull-request-arrow	development	code,version control,open	
git-pull-request-closed	development	code,version control,open,rejected,closed,cancelled,x	
git-pull-request-create	development	code,version control,open,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
git-pull-request-create-arrow	development	code,version control,open,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
git-pull-request-draft	development	code,version control,open,draft,dashed	
glass-water	food-beverage	beverage,drink,glass,water	
glasses	accessibility	glasses,spectacles	
globe	connectivity navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website	
globe-ban	connectivity navigation security	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,web,banned,geo blocking,offline,parental controls,content filter,region lock,public access,access control,domain blocking,region restriction	
globe-check	connectivity navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,web,available,online,status	
globe-clock	connectivity navigation time	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,world clock,timezone,international time,time conversion,time difference,local time	
globe-code	connectivity development navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,coding,programming,development,developer,dev,digital,access,link	
globe-lock	connectivity security	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,vpn,encryption	
globe-off	connectivity navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute,avoid,offline,disconnected,no connection,network failure,signal off	
globe-plus	connectivity navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
globe-x	connectivity navigation	world,browser,language,translate,location,country,coverage,publish,connection,global,earth,globe,internet,planet,network,www,http,https,website,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,offline,disconnected,no connection,network failure,signal off	
goal	gaming	flag,bullseye,result,outcome,objective,okr	
golf-ball	sports	score,club,course,tee,fairway,green,putting,putt,golfer,hole,tournament,recreation,leisure,outdoor	
gpu	devices gaming	processor,cores,technology,computer,chip,circuit,specs,graphics processing unit,video card,display adapter,gddr,rendering,digital image processing,crypto mining	
graduation-cap	buildings education	school,university,learn,study,mortarboard,education,ceremony,academic,hat,diploma,bachelor's,master's,doctorate,skill,skills,expertise	
grape	food-beverage	fruit,wine,food	
graph-hub	connectivity development	network,nodes,edges,links,connections,relationships,structure,topology,load balancer,distribute,traffic,parallel,branch,hierarchy,routing,dispatcher,cluster,backend,fan-out,orchestration	
graph-path	charts finance travel	network,nodes,edges,links,connections,relationships,structure,topology,line,dot,analysis,branch,branching,merging,converging,trail,route,analytics,timeline,waypoint,milestone,tracking,trend,sequence	
graph-ring	charts	network,nodes,edges,links,connections,relationships,structure,topology,cycle,loop,replication,consensus,cluster,peer-to-peer,p2p,mesh,distributed,decentralized,decentralization,ring topology,circular network	
graph-star	charts development	network,nodes,edges,links,connections,relationships,structure,topology,mind map,hub,dependencies,bonds,cluster,thoughts,ideas,concepts,molecule	
grid-2x2	design layout text	table,rows,columns,blocks,plot,land,geometry,measure,size,width,height,distance,surface area,square meter,acre,window,skylight	grid-2-x-2
grid-2x2-check	layout text	table,rows,columns,blocks,plot,land,geometry,measure,size,width,height,distance,surface area,square meter,acre,window,skylight,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,data	grid-2-x-2-check
grid-2x2-plus	layout text	table,rows,columns,blocks,plot,land,geometry,measure,size,width,height,distance,surface area,square meter,acre,window,skylight,plus,add,new,create,+,increase,increment,extra,insert,addition,added,data	grid-2-x-2-plus
grid-2x2-x	layout text	table,rows,columns,blocks,plot,land,geometry,measure,size,width,height,distance,surface area,square meter,acre,window,skylight,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,data	grid-2-x-2-x
grid-3x2	design layout text	table,rows,columns,blocks,plot,land,geometry,measure,size,width,height,distance,surface area,square meter,acre,window	grid-3-x-2
grid-3x3	design layout text	table,rows,columns	grid grid-3-x-3
grid-3x3-off	design layout text	table,rows,columns,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,guides,snap,canvas,spreadsheet,cells,data table,diagram,overlay	grid-3-x-3-off
grid-lines	design gaming layout math text tools	table,rows,columns,cells,borders,dividers,separators,spreadsheet,borderless,frameless,guides,number,pound,tic-tac-toe,noughts and crosses	
grid-lines-horizontal	design layout text	lines,list,queue,preview,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawers,table,rows,borders,dividers,separators,spreadsheet,stripes,ruled	
grid-lines-vertical	design layout text	lines,list,queue,preview,parallel,series,split,vertical,horizontal,thirds,triple,center,middle,alignment,even,sidebars,drawers,gutters,fold,reflow,typography,pagination,pages,table,columns,borders,dividers,separators,spreadsheet	
grip	layout	grab,dots,handle,move,drag	
grip-horizontal	layout	grab,dots,handle,move,drag	
grip-vertical	layout	grab,dots,handle,move,drag	
groceries	food-beverage shopping	food,vegetables,health,grocery,market,farmer,produce,pantry,paper bag,shop,supermarket,retail,delivery,larder,provisions,takeout	
group	design layout	cubes,packages,parts,units,collection,cluster,gather,dashed	
guitar	multimedia	acoustic,instrument,strings,riff,rock,band,country,concert,performance,play,lead,loud,music,audio,sound,noise	
guitar-electric	multimedia	acoustic,instrument,strings,riff,rock,band,country,concert,performance,play,lead,loud,music,audio,sound,noise	
half-note	multimedia	audio,music,sound,note,crotchet,minim,quarter note	music-3
ham	food-beverage	food,pork,pig,meat,bone,hock,knuckle,gammon,cured	
hamburger	food-beverage	burger,cheeseburger,meat,beef,patty,bun,fast food,junk food,takeaway,takeout,snack,dish,restaurant,lunch,meal,savory,savoury,cookery,cooking,grilled,barbecue,barbeque,bbq,lettuce,tomato,relish,pickles,onions,ketchup,mustard,mayonnaise	
hammer	home tools	mallet,nails,diy,toolbox,build,construction	
hammer-ball-peen	tools	hammer,mallet,bumping,bodywork,auto,repair,machinist,metalwork	
hand	accessibility cursors	wave,move,mouse,grab,welcome,hello,hi,greeting,goodbye,bye	
hand-coins	finance	savings,banking,money,finance,offers,mortgage,payment,received,wage,payroll,allowance,pocket money,handout,pennies,loan,lending,borrow,debt,salary	
hand-fist	emoji social sports	clench,strength,power,unity,solidarity,rebellion,victory,triumph,support,fight,combat,brawl	
hand-grab	cursors design layout	hand	grab
hand-heart	social	favorite,favourite,like,love,save,wishlist,reaction,health,emotion	
hand-helping	emoji social	agreement,help,proposal,charity,begging,terms	helping-hand
hand-metal	emoji multimedia	rock	
hand-platter	food-beverage people	waiter,waitress,restaurant,table service,served,dinner,dining,meal,course,luxury	
hand-truck	shopping transportation	dolly,trolley,cart,delivery,moving,warehouse,logistics,shipping,package,transport,box,storage,packed,inventory,tracking,order,product,barrow,cargo,freight,hauling,loading,unloading	
handbag	shopping travel	bag,baggage,carry,clutch,fashion,luggage,purse,tote,travel	
handle-bottom-right	design layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,mouse,grab,handle,move,drag,resize,corner	
hands-folded	emoji social	prayer,namaste,anjali mudra,blessing,worship,spiritual,religious,please,thanks,thank you,gratitude,greeting,respect,begging,faith,meditation,mindfulness	
handshake	finance social	agreement,partnership,deal,business,assistance,cooperation,friendship,union,terms	
hard-drive	development devices files	computer,server,memory,data,ssd,disk,hard disk,storage,hardware,backup,media	
hard-drive-download	development devices files	computer,server,memory,data,ssd,disk,hard disk,storage,hardware,backup,media,import,export,save,pull,install,installation	
hard-drive-upload	development devices files	computer,server,memory,data,ssd,disk,hard disk,storage,hardware,backup,media,file,save	
hard-hat	tools	helmet,construction,safety	
hash	social text	hashtag,number,pound	
hat-glasses	account security social	incognito,disguise,costume,masked,anonymous,anonymity,privacy,private browsing,stealth,hidden,undercover,cloak,invisible,ghost,spy,agent,detective,identity,cap,fedora,spectacles,shades,sunglasses,eyewear	
haze	weather	mist,fog	
hd	devices multimedia	alphabet,character,text,font,typography,tv,resolution,video,high definition,720p,1080p	
hdmi-port	connectivity devices multimedia	socket,plug,slot,controller,connector,interface,console,signal,audio,video,visual,av,data,input,output	
heading-1	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h1	
heading-2	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h2	
heading-3	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h3	
heading-4	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h4	
heading-5	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h5	
heading-6	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement,digit,number,numeral,numeric,numerical,h6	
headphone-off	devices multimedia	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,music,audio,sound,mute	
headphones	devices multimedia	music,audio,sound	
headset	communication devices gaming multimedia	music,audio,sound,gaming,headphones,headset,call,center,phone,telephone,voip,video,customer service,customer support,helpdesk	
heart	emoji gaming medical shapes social	favorite,favourite,like,love,save,wishlist,reaction,health,emotion,suit,playing,cards	
heart-crack	emoji	heartbreak,sadness,emotion	
heart-handshake	emoji social	agreement,charity,help,deal,terms,emotion,together,handshake,insurance	
heart-minus	social	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unlike,unfavorite,damage	
heart-off	social	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unlike,dislike,hate,emotion	
heart-plus	social	favorite,favourite,like,love,save,wishlist,reaction,health,plus,add,new,create,+,increase,increment,extra,insert,addition,added,support	
heart-pulse	medical	heartbeat,pulse,health,medical,blood pressure,cardiac,systole,diastole	
heart-x	gaming social	x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,unlike,unfavorite	
heater	devices home travel	heating,warmth,comfort,fire,stove,electric,electronics,amenities	
helicopter	transportation travel	transport,flying,rotor,aviation,helipad,gear,flyer,technology,helicopter,aircraft,vehicle	
help-circle	accessibility notifications text	help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol	
hexagon	development shapes	shape,node.js,logo	
highlighter	design education text	mark,text	
hiking-stick	nature navigation sports travel	hiking,walking,stick,trekking,trail,pole,backpacking,outdoors,mountains	
hockey-stick	sports	sport,campus,puck,athlete,ice,player,goal,cricket,bat,sports,game,equipment,stick,ball,match,play	ice-hockey
hole	shapes tools	opening,cavity,pit,void,tunnel,portal,bore,aperture,cutout,pothole,drilling,3d,cad,terrain,hazard	
hop	food-beverage	beer,brewery,drink	
hop-off	food-beverage	beer,brewery,drink,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,hop free,allergy,intolerance,diet	
hospital	buildings medical navigation	infirmary,sanatorium,healthcare,doctor,hospice,clinic,emergency room,ward,building,medical,vet,sick,patient	
hot-air-balloon	transportation travel	aircraft,flight,adventure,travel,sky,celebration,festive	
hotel	buildings navigation travel	building,hostel,motel,inn	
hourglass	gaming time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,sandglass	
hourglass-cog	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,sandglass,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,countdown,timeout,expiration	
house	buildings home navigation	home,living,building,residence,architecture,homepage	home
house-arrow-left	account arrows buildings home	home,living,building,residence,architecture,homepage,direction,movement,horizontal,leftward,leftwards,west,enter,entry,check-in,arrival,ingress,sign in,automation,check in,arriving,sign-in,signin,login,presence,presence detection,smart home,iot,geofencing,access,welcome	
house-arrow-right	account arrows buildings home	home,living,building,residence,architecture,homepage,direction,movement,horizontal,rightward,rightwards,east,exit,checkout,departure,egress,sign out,automation,rental,booking,vacating,move-out,guest,tenant,property management,presence detection,away mode,security,logout	
house-cog	buildings home	home,living,building,residence,architecture,homepage,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,property,automation	
house-crack-ground	buildings nature	home,living,building,residence,architecture,homepage,earthquake,quake,seismic,tremor,disaster,hazard,damage,fracture,insurance	
house-heart	buildings home	home,living,building,residence,architecture,homepage,favorite,favourite,like,love,save,wishlist,reaction,health,home sweet home,abode,healthy living,lifestyle	
house-plug	buildings home sustainability	home,living,building,residence,architecture,homepage,autarky,energy	
house-plus	buildings medical	home,living,building,residence,architecture,homepage,plus,add,new,create,+,increase,increment,extra,insert,addition,added,medical	
house-plus-center	buildings home medical navigation	home,living,building,residence,architecture,homepage,plus,add,new,create,+,increase,increment,extra,insert,addition,added,center,centre,middle,house,medical,health,clinic,healthcare,cross,first aid,doctor,home care,home visit,telemedicine,remote care	
house-wifi	buildings connectivity home	home,living,building,residence,architecture,homepage,connection,signal,wireless,network,connectivity	
houses	buildings home	homes,housing,estate,living,buildings,development,residences,residential,village,neighbourhood,accommodation,community,dwellings,architecture	
ice-cream-bowl	food-beverage	gelato,food,dessert,dish,restaurant,course,meal	ice-cream-2
ice-cream-cone	food-beverage	gelato,food	ice-cream
ice-skate	sports	skates,ice rink,figure skating,speed skating,boots,shoes,footwear,winter	
id-card	account security	card,badge,identity,authentication,secure	
id-card-lanyard	account security	card,badge,identity,authentication,secure,id-card,id-card-lanyard,employee,gate-pass,job,career,employment,hiring,experience	
image	files multimedia photography text	picture,photo	
image-down	files multimedia photography text	picture,photo,direction,movement,vertical,downward,downwards,south,descend,page down,download,save,export	
image-exclamation-point	files multimedia notifications photography text	picture,photo,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,low resolution,corrupted,broken,invalid,sensitive	
image-minus	files multimedia photography	picture,photo,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
image-off	files multimedia photography	picture,photo,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
image-play	files multimedia photography text	picture,photo,start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,gif	
image-plus	files multimedia photography	picture,photo,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
image-sparkles	ai multimedia photography	picture,photo,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,enhance	
image-up	files multimedia photography text	picture,photo,direction,movement,vertical,upward,upwards,north,ascend,page up,upload,import	
image-upscale	multimedia photography	picture,photo,resize,sharpen,increase	
images	files multimedia photography text	picture,photo,multiple,copy,gallery,album,collection,slideshow,showcase	
import	arrows files	save	
inbox	mail	email	
indian-rupee	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
infinity	math multimedia	unlimited,forever,loop,math,ci/cd,cicd,devops,pipeline	
info	accessibility notifications	alphabet,character,text,font,typography,about,advice,clue,details,help,hint,indicator,information,knowledge,notice,status,support,tooltip	
inspection-panel	tools	access,cover,tile,metal,materials,screws	
italic	letters-digits text	alphabet,character,text,font,typography,oblique,format	
iteration-ccw	arrows development	arrow,right	
iteration-cw	arrows development	arrow,left	
iv-bag	medical	intravenous,therapy,infusion,medicine,medication,treatment,healthcare,hydration,vitamin,supplement,blood,donation,chemotherapy,clinic,feeding tube,administration,health,regeneration	
jacket	shopping sports	outerwear,fashion,apparel,styled,warm,outfit,wear,coat,blazer,tuxedo,tailor,uniform,attire,clothing,clothes,shopping,cold,warmth,winter,outdoors	
japanese-yen	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
joystick	devices gaming	game,console,control stick	
kanban	charts development	projects,manage,overview,board,tickets,issues,roadmap,plan,intentions,productivity,work,agile,code,coding	
kayak	sports transportation	kayak,boat,paddle,water,sport,recreation,adventure,outdoors,equipment,lake,ocean	
kazakh-tenge	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,kazakhstan	
key	account security	key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,login,fob	
key-round	account security	key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,login,fob	
key-square	account security	key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,login,fob,car key	
keyboard	development devices text	layout,spell,settings,mouse	
keyboard-music	devices multimedia	music,audio,sound,noise,notes,keys,chord,octave,midi,controller,instrument,electric,signal,digital,studio,production,producer,pianist,piano,play,performance,concert	
keyboard-off	development devices text	layout,spell,settings,mouse,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unkeys	
lambda	development letters-digits math science text	alphabet,character,text,font,typography,greek,symbol,math,function,programming,serverless,anonymous,functional,cloud,wavelength,calculus,linear algebra	
lamp	home	lighting,household,home,furniture	
lamp-ceiling	home	lighting,household,home,furniture	
lamp-desk	home	lighting,household,home,furniture,office,desk	
lamp-floor	home	lighting,household,home,furniture,floor	
lamp-wall-down	home	lighting,household,home,furniture,direction,movement,vertical,downward,downwards,south,descend,page down,wall	
lamp-wall-up	home	lighting,household,home,furniture,direction,movement,vertical,upward,upwards,north,ascend,page up,wall	
land-plot	math navigation	area,surface,square metres,allotment,parcel,property,plane,acres,measure,distance,isometric,flag,golf course,hole	
landmark	buildings finance navigation	bank,building,capitol,finance,money,museum,art gallery,hall,institute,pediment,portico,doric,columns,pillars,classical,architecture,government,institution,monument,site,history,historic,library,temple,ancient,structure,loan,lending	
languages	text	alphabet,character,text,font,typography,translate	
laptop	devices	computer,screen,remote	
laptop-minimal	devices	computer,screen,remote	laptop-2
laptop-minimal-check	devices notifications	computer,screen,remote,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
laptop-minimal-off	connectivity devices	computer,screen,remote,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,share,offline,disconnected,stop sharing,sign out,revoke	
laptop-minimal-x	devices	computer,screen,remote,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,stop,disconnected,unsupported,end session,crash	
laser	tools	annotation,beam,draw,guide,highlight,pointer,presentation,screen,spotlight,pointer device,projection	
lasso	cursors design	select,cursor	
lasso-select	cursors design	select,cursor	
layer-arrow-down	design layout	direction,movement,vertical,downward,downwards,south,descend,page down,move back,backward,lower,demote,step back,behind,reorder,arrange,layer,layers,stack,stacking,z-index,depth,graphics,design	
layer-arrow-up	design layout	direction,movement,vertical,upward,upwards,north,ascend,page up,move forward,forward,raise,lift,promote,advance,step forward,reorder,arrange,stack,stacking,z-index,depth,graphics,design	
layers	design layout	stack,pile,pages,sheets,paperwork,copies,copy	layers-3
layers-2	design layout	stack,pile,pages,sheets,paperwork,copies,copy,duplicate,double,shortcuts	
layers-arrow-down	design layout	stack,pile,pages,sheets,paperwork,copies,copy,direction,movement,vertical,downward,downwards,south,descend,page down,send to back,send backward,back,background,bottom,bottommost,lower,demote,behind,reorder,arrange,stacking,z-index,depth,graphics,design	
layers-arrow-up	design layout	stack,pile,pages,sheets,paperwork,copies,copy,direction,movement,vertical,upward,upwards,north,ascend,page up,bring to front,bring forward,front,foreground,top,topmost,raise,lift,promote,reorder,arrange,stacking,z-index,depth,graphics,design	
layers-minus	design layout	stack,pile,pages,sheets,paperwork,copies,copy,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,layers	
layers-plus	design layout	stack,pile,pages,sheets,paperwork,copies,copy,plus,add,new,create,+,increase,increment,extra,insert,addition,added,layers,positive,upgrade	
layout-arrow-down	design layout	direction,movement,vertical,downward,downwards,south,descend,page down,layout,flex,flexbox,flex-direction,column,auto layout,arrange,order,flow,stack	
layout-arrow-right	design layout	direction,movement,horizontal,rightward,rightwards,east,layout,flex,flexbox,flex-direction,row,auto layout,arrange,order,flow,stack	
layout-dashboard	design layout	masonry,brick	
layout-freeform	design layout	layout,freeform,free,absolute,position,auto layout,unaligned,scattered,arrange,blocks,canvas,frame	
layout-grid	design layout	app,home,start,apps,menu,block,applications,collection,dashboard,overview,tiles,grid,matrix,launcher,widgets,ui,circles,shortcuts	
layout-grid-circles	design layout	app,home,start,apps,menu,block,applications,collection,dashboard,overview,tiles,grid,matrix,launcher,widgets,ui,circles,shortcuts,dot matrix,dots	
layout-grid-plus	design layout	app,home,start,apps,menu,block,applications,collection,dashboard,overview,tiles,grid,matrix,launcher,widgets,ui,circles,shortcuts,plus,add,new,create,+,increase,increment,extra,insert,addition,added,structure,rows,columns,expand,interface,design,section,widget,tile	
layout-list	design layout text	text,typography,typesetting,formatting,writing,lines,paragraph,todo,tasks,items,pending,image,photo	
layout-panel-left	design layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,app,home,start,grid	
layout-panel-top	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,window,webpage,section,grid,template,structure	
layout-template	layout	window,webpage,block,section	
leaf	nature sustainability	sustainability,nature,energy,plant,autumn	
leafy-green	food-beverage sustainability	salad,lettuce,vegetable,chard,cabbage,bok choy	
leather	design gaming shopping	animal hide,rawhide,suede,tanning,tannery,material,fabric,upholstery,crafting,offcut,repair,restoration,conditioning,armor,armour	
leather-off	design gaming shopping	animal hide,rawhide,suede,tanning,tannery,material,fabric,upholstery,crafting,offcut,repair,restoration,conditioning,armor,armour,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,animal-free,cruelty-free,vegan,vegan leather,faux leather,synthetic leather,imitation leather	
lectern	communication education	pulpit,podium,stand	
lens	photography science tools	optics,reflection,camera,photography,focus,effect,shader,post-process,visual,contact lens,glass,magnify,translucent,transparent,orb,bubble,zoom	
lens-concave	science tools	concave,lens,optics,light,magnification,curved,focus,refraction,science,physics,eyeglass,telescope,microscope	
lens-convex	science tools	convex,lens,optics,magnification,focus,light,refraction,physics,eyeglass,telescope,microscope,curved,science	
letter-a	letters-digits text	alphabet,character,text,font,typography,uppercase,grade,rating,accessibility,blood type,audio,ampere,electricity,appearance	
letter-b	letters-digits text	strong,emphasis,format,alphabet,character,text,font,typography,uppercase,bold,blood type,byte,computing,b-side,bus,transit	
letter-c	letters-digits	alphabet,character,text,font,typography,uppercase,celsius,temperature,carbon,chemistry,grade,rating	
letter-d	letters-digits	alphabet,character,text,font,typography,uppercase,drive,gear,diameter,measurement,vitamin,grade,rating	
letter-e	letters-digits	alphabet,character,text,font,typography,uppercase,explicit,content rating,east,empty,energy,grade,rating	
letter-f	letters-digits	alphabet,character,text,font,typography,uppercase,fahrenheit,temperature,female,fail,grade,rating,force,aperture,f-stop,camera	
letter-g	letters-digits	alphabet,character,text,font,typography,uppercase,gravity,g-force,gram,measurement	
letter-h	letters-digits text	html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement	heading
letter-i	letters-digits	alphabet,character,text,font,typography,uppercase,information,help,input,current,electricity	
letter-j	letters-digits	alphabet,character,text,font,typography,uppercase,joule,energy,java,javascript,code	
letter-k	letters-digits	alphabet,character,text,font,typography,uppercase,thousand,kilo,kelvin,temperature,potassium,chemistry	
letter-l	letters-digits	alphabet,character,text,font,typography,uppercase,learner,driver,litre,left,length,measurement	
letter-m	letters-digits	alphabet,character,text,font,typography,uppercase,million,mega,metre,measurement,male,medium,size	
letter-n	letters-digits	alphabet,character,text,font,typography,uppercase,north,neutral,gear,new,nitrogen,chemistry,newton,force,sample size,statistics	
letter-o	letters-digits	alphabet,character,text,font,typography,uppercase,oxygen,chemistry,blood type,off,zero,marker	
letter-p	letters-digits	alphabet,character,text,font,typography,uppercase,parking,phosphorus,chemistry,p-value,statistics,piano,soft,music,page,probability,math	
letter-q	letters-digits	alphabet,character,text,font,typography,uppercase,question,help,queue,charge,electricity,quality,rating	
letter-r	letters-digits	alphabet,character,text,font,typography,uppercase,registered trademark,trademark,right,reverse,gear,resistance,electricity,radius,geometry,rating,review	
letter-s	letters-digits	alphabet,character,text,font,typography,uppercase,south,small,size,second,time,sulfur,chemistry,save,siemens,electricity	
letter-spacing	text	alphabet,character,text,font,typography,tracking,kerning,design,lettering,letters,characters,formatting	
letter-t	letters-digits text	alphabet,character,text,font,typography,uppercase,tesla,magnetism,temperature,tonne,measurement,time	
letter-u	letters-digits	alphabet,character,text,font,typography,uppercase,rack unit,server,equipment,uranium,chemistry	
letter-v	letters-digits	alphabet,character,text,font,typography,uppercase,voltage,volt,electricity,volume,victory,success,vegan,vegetarian,video	
letter-w	letters-digits	alphabet,character,text,font,typography,uppercase,watt,power,west,width,measurement,tungsten,chemistry,win	
letter-x	letters-digits	alphabet,character,text,font,typography,uppercase,close,dismiss,multiply,math,unknown,variable,x-axis,axis,intersection,cross,chromosome	
letter-y	letters-digits	alphabet,character,text,font,typography,uppercase,y-axis,axis,yes,confirm,year,time,chromosome	
letter-z	letters-digits	alphabet,character,text,font,typography,uppercase,z-axis,axis,sleep,rest,impedance,electricity,atomic number,chemistry	
letters	letters-digits	alphabet,character,text,font,typography,abc,alphabetical,characters,language,literacy,spelling	
library	education multimedia text	books,reading,written,authors,stories,fiction,novels,information,knowledge,education,high school,university,college,academy,learning,study,research,collection,vinyl,records,albums,music,package,wiki,knowledge base	
library-big	education multimedia text	books,reading,written,authors,stories,fiction,novels,information,knowledge,education,high school,university,college,academy,learning,study,research,collection,vinyl,records,albums,music,package,wiki,knowledge base	
life-buoy	accessibility medical	preserver,life belt,lifesaver,help,rescue,ship,ring,raft,inflatable,wheel,donut,customer service,customer support,helpdesk	
ligature	text	alphabet,character,text,font,typography,alternates,alternatives	
lightbulb	home photography	idea,bright,lights,suggest,suggestion	
lightbulb-off	home photography	idea,bright,lights,suggest,suggestion,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
lighthouse	buildings navigation travel	lighthouse,beacon,coast,navigation,tower,sea,ocean,maritime,guide,safety,light,shine,port,marine,faro,signal,nautical,harbor,shore,light beam,wayfinding,guidance,onboarding,help,landmark	
line-dot-bottom-vertical	development navigation	code,version,control,station,waypoint,start,first	
line-dot-left-horizontal	development navigation	direction,movement,horizontal,leftward,leftwards,west,line,left,shape,symbol,navigation,arrow,pointer,code,version control,waypoint,stop,start,first,station	
line-dot-right-horizontal	development navigation	direction,movement,horizontal,rightward,rightwards,east,code,version control,waypoint,stop,station,last,end	
line-dot-top-vertical	development navigation	arrow,pointer,direction,indicator,code,version,control,waypoint,stop,station,last,end	
line-height	text	alphabet,character,text,font,typography,leading,letters,characters,spacing,paragraph,formatting,editor,readability,typesetting	
line-squiggle	design math shapes	stroke,path,segment,vector,graphics,design,shape,curve,snakes,annotate,doodle,pen,tool,gesture,draw,wave,art,road	
line-style	design	stroke,path,segment,vector,graphics,design,shape,curve,style,dashed,border	
link	text	chain,url,www,http,https,website,hyperlink,web address	
link-broken	text	chain,url,www,http,https,website,hyperlink,web address,unlink,unchain	unlink
link-horizontal	text	chain,url,www,http,https,website,hyperlink,web address	link-2
link-horizontal-broken	text	chain,url,www,http,https,website,hyperlink,web address,unlink,unchain	unlink-2
link-horizontal-off	text	chain,url,www,http,https,website,hyperlink,web address,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unlink,unchain	link-2-off
link-interlocked	text	chain,url,www,http,https,website,hyperlink,web address	
link-off	text	chain,url,www,http,https,website,hyperlink,web address,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unlink,unchain	
list	text	text,typography,typesetting,formatting,writing,lines,paragraph,options	
list-check	text	text,typography,typesetting,formatting,writing,lines,paragraph,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,list,bom,checklist	
list-checks	text	text,typography,typesetting,formatting,writing,lines,paragraph,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,items,pending,checklist	
list-chevrons-down-up	text	text,typography,typesetting,formatting,writing,lines,paragraph,options,direction,movement,vertical,downward,downwards,south,descend,page down,upward,upwards,north,ascend,page up,items,collapse,fold,expand,unfold,details,disclosure,show,hide,toggle,accordion,more,less	
list-chevrons-up-down	text	text,typography,typesetting,formatting,writing,lines,paragraph,options,direction,movement,vertical,upward,upwards,north,ascend,page up,downward,downwards,south,descend,page down,items,collapse,fold,expand,unfold,details,disclosure,show,hide,toggle,accordion,more,less	
list-clock	text time	text,typography,typesetting,formatting,writing,lines,paragraph,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,log,recent,updated,revision,activity,audit,list	
list-collapse	text	text,typography,typesetting,formatting,writing,lines,paragraph,items,collapse,fold,expand,unfold,details,disclosure,show,hide,toggle,accordion,more,less	
list-end	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,queue,bottom,end,playlist	
list-filter	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,options	
list-filter-plus	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,options,plus,add,new,create,+,increase,increment,extra,insert,addition,added,filter	
list-indent-decrease	development text	text,typography,typesetting,formatting,writing,lines,paragraph,tab	outdent indent-decrease
list-indent-increase	development text	text,typography,typesetting,formatting,writing,lines,paragraph,tab	indent indent-increase
list-minus	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,playlist,song,unqueue	
list-music	multimedia	text,typography,typesetting,formatting,writing,lines,paragraph,playlist,queue,music,audio,playback	
list-ordered	text	text,typography,typesetting,formatting,writing,lines,paragraph,digit,number,numeral,numeric,numerical,order,queue	
list-plus	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,plus,add,new,create,+,increase,increment,extra,insert,addition,added,playlist,song,track	
list-restart	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,reset,refresh,reload,playlist,replay	
list-sort-ascending	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,list,organization,categories,presentation	
list-sort-descending	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,sort,order,arrange,reorder,ascending,descending,increasing,decreasing,rising,falling,ordering,arrangement,sequence,ranking,filter,list,organization,categories,presentation	
list-start	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,queue,top,start,next,playlist	
list-todo	text	text,typography,typesetting,formatting,writing,lines,paragraph,todo,done,check,tick,complete,tasks,items,pending,checklist	
list-tree	files layout text	text,typography,typesetting,formatting,writing,lines,paragraph,tree,browser	
list-video	multimedia	text,typography,typesetting,formatting,writing,lines,paragraph,playlist,video,playback	
list-x	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,playlist,subtract,unqueue	
list-x-corner	multimedia text	text,typography,typesetting,formatting,writing,lines,paragraph,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,playlist,subtract,unqueue,mark,sharp,options,bottom,to-do,checklist,item,task,entry,queue	
loader	cursors	loading,wait,busy,progress,spinner,spinning,throbber	
loader-circle	cursors	loading,wait,busy,progress,spinner,spinning,throbber,circle	loader-2
loader-pinwheel	cursors	loading,wait,busy,progress,spinner,spinning,throbber,beach ball,frozen,freeze	
locate	navigation	map,gps,location,cross	
locate-fixed	navigation	map,gps,location,cross	
locate-off	navigation	map,gps,location,cross,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
lock	security	lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,admin	
lock-keyhole	security	lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,admin	
lock-keyhole-open	security	lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,admin	unlock-keyhole
lock-open	security	lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,admin	unlock
log-in	account arrows	sign in,arrow,enter,auth	
log-out	account arrows	sign out,arrow,exit,auth,quit	
logs	development text	text,typography,typesetting,formatting,writing,lines,paragraph,options,list,menu,order,queue,tasks,logs	
lollipop	food-beverage	lolly,candy,sugar,food,sweet,dessert,spiral	
luggage	transportation travel	baggage,luggage,travel,suitcase	
magnet	design science	horseshoe,lock,science,snap	
mail	mail	email,message,letter,unread	
mail-badge	communication mail security	email,message,letter,unread,certified,registered,seal,stamp,verified,envelope,rosette,signed,official,delivery	
mail-check	mail	email,message,letter,unread,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,subscribe,delivered,read	
mail-clock	communication mail notifications time	email,message,letter,unread,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,scheduled,send later,delivery,reminder,outgoing	
mail-dot	mail notifications	email,message,letter,unread,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,current,mail,envelope,communication,post,send,address	
mail-exclamation-point	mail notifications	email,message,letter,unread,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,delivery error	mail-warning mail-alert
mail-minus	mail	email,message,letter,unread,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
mail-open	mail	email,message,letter,unread,read	
mail-pen	mail	email,message,letter,unread,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,reply	
mail-plus	mail	email,message,letter,unread,plus,add,new,create,+,increase,increment,extra,insert,addition,added,compose,invite,invitation	
mail-question-mark	mail	email,message,letter,unread,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,delivery,undelivered	mail-question
mail-search	mail	email,message,letter,unread,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
mail-send	communication mail	email,message,letter,unread,send,resend,retry,invite,invitation,outgoing,outbox,submit,delivery,dispatch	
mail-x	mail	email,message,letter,unread,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
mailbox	mail	emails,messages,letters,mailing list,newsletter	
mails	mail	emails,messages,letters,multiple,mailing list,newsletter,copy	
mango	food-beverage	fruit,food,tropical,summer,exotic,healthy,ripe,yellow,juice,smoothie,snack,produce	
map	navigation travel	location,navigation,travel	
map-minus	navigation travel	location,navigation,travel,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,drop	
map-pin	navigation travel	location,waypoint,marker,drop	
map-pin-check	navigation travel	location,waypoint,marker,drop,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,added	
map-pin-check-inside	navigation travel	location,waypoint,marker,drop,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,added	
map-pin-house	navigation travel	location,waypoint,marker,drop,home,living,building,residence,architecture,address,poi,real estate,property,navigation,destination,geolocation,place,landmark	
map-pin-minus	navigation travel	location,waypoint,marker,drop,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
map-pin-minus-inside	navigation travel	location,waypoint,marker,drop,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
map-pin-off	navigation travel	location,waypoint,marker,drop,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,remove	
map-pin-pen	navigation travel	location,waypoint,marker,drop,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	location-edit
map-pin-plus	navigation travel	location,waypoint,marker,drop,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
map-pin-plus-inside	navigation travel	location,waypoint,marker,drop,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
map-pin-search	navigation travel	location,waypoint,marker,drop,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,navigation,travel	
map-pin-x	navigation travel	location,waypoint,marker,drop,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
map-pin-x-inside	navigation travel	location,waypoint,marker,drop,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
map-pinned	navigation travel	location,waypoint,marker,drop	
map-plus	navigation travel	location,navigation,travel,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
margin	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui	
margin-bottom	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis	
margin-horizontal	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,right,right edge,rightmost,right side	
margin-left	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,indent	
margin-right	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis	
margin-top	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis	
margin-vertical	design layout	margin,design,style,padding,spacing,gap,outer spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,bottom,bottommost,bottom edge,lower edge,lower,below	
mars	medical people	gender,sex,male,masculine,man,boy	
mars-stroke	medical people	gender,androgyne,transgender	
martini	food-beverage	cocktail,alcohol,beverage,bar,drink,glass,spirit,party,celebration,mixer	
maximize	design layout	fullscreen,expand,unfold,dashed	
maximize-2	arrows design layout	fullscreen,expand,unfold,dashed,arrows	
medal	gaming sports	prize,sports,winner,trophy,award,achievement	
megaphone	communication multimedia notifications	advertisement,announcement,attention,alert,loudspeaker,megaphone,notification	
megaphone-off	communication multimedia notifications	advertisement,announcement,attention,alert,loudspeaker,megaphone,notification,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,silent	
memory-stick	devices	ram,random access,technology,computer,chip,circuit,specs,capacity,gigabytes,gb	
menu	layout	bars,navigation,hamburger,options	
merge	arrows development	combine,join,unite	
message-circle	communication social	comment,chat,conversation,dialog,feedback,speech bubble	
message-circle-check	communication social	comment,chat,conversation,dialog,feedback,speech bubble,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,moderate	
message-circle-code	communication development social	comment,chat,conversation,dialog,feedback,speech bubble,coding,programming,development,developer,dev,code review	
message-circle-dashed	communication social	comment,chat,conversation,dialog,feedback,speech bubble,dashed,dotted,broken line,draft	
message-circle-dashed-check	communication social	comment,chat,conversation,dialog,feedback,speech bubble,dashed,dotted,broken line,draft,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,pending,provisional,verification,confirmation,status,approval,moderate,resolved	
message-circle-exclamation-point	communication notifications social	comment,chat,conversation,dialog,feedback,speech bubble,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,report,abuse,offense,protected	message-circle-warning message-circle-alert
message-circle-heart	communication social	comment,chat,conversation,dialog,feedback,speech bubble,favorite,favourite,like,love,save,wishlist,reaction,health,positive,interest,valentine,dating,date	
message-circle-more	communication social	comment,chat,conversation,dialog,feedback,speech bubble,typing,writing,responding,ellipsis,etc,et cetera,...,…	
message-circle-off	communication social	comment,chat,conversation,dialog,feedback,speech bubble,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,off,disable,hide,restricted,turn off,block,/,inactive,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,silence,mute,moderate	
message-circle-plus	communication social	comment,chat,conversation,dialog,feedback,speech bubble,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
message-circle-question-mark	communication social	comment,chat,conversation,dialog,feedback,speech bubble,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol	message-circle-question
message-circle-reply	communication social	comment,chat,conversation,dialog,feedback,speech bubble,reply,response	
message-circle-text	communication social	comment,chat,conversation,dialog,feedback,speech bubble,text,typography,typesetting,formatting,writing,lines,paragraph,speech,bubble,sms,texting,messaging,dm,discussion,thread,transcript,written,support,chatbot	
message-circle-x	communication social	comment,chat,conversation,dialog,feedback,speech bubble,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,silence,mute,moderate	
message-square	communication social	comment,chat,conversation,dialog,feedback,speech bubble	
message-square-check	communication social	comment,chat,conversation,dialog,feedback,speech bubble,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,moderate	
message-square-code	communication development social	comment,chat,conversation,dialog,feedback,speech bubble,coding,programming,development,developer,dev,code review	
message-square-dashed	communication social	comment,chat,conversation,dialog,feedback,speech bubble,dashed,dotted,broken line,draft	
message-square-diff	communication development files social	comment,chat,conversation,dialog,feedback,speech bubble,add,patch,difference,plus,minus,plus-minus,math,code review,coding,version control,git	
message-square-dot	communication notifications social	comment,chat,conversation,dialog,feedback,speech bubble,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,unresolved	
message-square-exclamation-point	communication notifications social	comment,chat,conversation,dialog,feedback,speech bubble,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,report,abuse,offense,protected	message-square-warning message-square-alert
message-square-heart	communication social	comment,chat,conversation,dialog,feedback,speech bubble,favorite,favourite,like,love,save,wishlist,reaction,health,positive,interest,valentine,dating,date	
message-square-lock	communication security social	comment,chat,conversation,dialog,feedback,speech bubble,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked	
message-square-more	communication social	comment,chat,conversation,dialog,feedback,speech bubble,typing,writing,responding,ellipsis,etc,et cetera,...,…	
message-square-off	communication social	comment,chat,conversation,dialog,feedback,speech bubble,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,off,disable,hide,restricted,turn off,block,/,inactive,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,silence,mute,moderate	
message-square-plus	communication social	comment,chat,conversation,dialog,feedback,speech bubble,plus,add,new,create,+,increase,increment,extra,insert,addition,added,suggest,suggestion	
message-square-quote	communication social text	comment,chat,conversation,dialog,feedback,speech bubble,blockquote,quotation,indent,reply,response	
message-square-reply	communication social	comment,chat,conversation,dialog,feedback,speech bubble,reply,response	
message-square-share	communication social	comment,chat,conversation,dialog,feedback,speech bubble,network,forward	
message-square-text	communication social	comment,chat,conversation,dialog,feedback,speech bubble,text,typography,typesetting,formatting,writing,lines,paragraph	
message-square-x	communication social	comment,chat,conversation,dialog,feedback,speech bubble,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,silence,mute,moderate	
messages-circle	communication social	comment,chat,conversation,dialog,feedback,speech bubbles,copy,multiple,discussion,interview,debate,group,group chat,threads,unread,bubble,messaging	
messages-square	communication social	comment,chat,conversation,dialog,feedback,speech bubbles,copy,multiple,discussion,interview,debate	
metronome	multimedia time	metronome,tempo,rhythm,beat,bpm,music,audio,sound,practice,timing,timer,time,pulse,sync,cadence,control,playback,studio,tool	
mic	communication devices multimedia	record,sound,listen,radio,podcast,microphone	
mic-audio-lines	communication devices multimedia	record,sound,listen,radio,podcast,microphone,audio,waveform,sound waves,talk,voice,speech,stream,recording,transcription,dictation,voice assistant,noise cancellation,sound processing	
mic-off	communication devices multimedia	record,sound,listen,radio,podcast,microphone,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute	
mic-signal	communication connectivity devices multimedia	record,sound,listen,radio,podcast,microphone,audio,broadcast,signal,wireless,airwaves,talk,voice,speech,stream,live,voice chat,push to talk,transmission	podcast
mic-vocal	devices multimedia	record,sound,listen,radio,podcast,microphone,lyrics,voice,music,karaoke,singing	mic-2
microchip	devices	processor,cores,technology,computer,chip,integrated circuit,memory,ram,specs,gpu,gigahertz,ghz	
microscope	medical science	medical,education,science,imaging,research	
microwave	food-beverage home	oven,cooker,toaster oven,bake	
midi-port	connectivity devices multimedia	musical instrument digital interface,port,connector,socket,jack,din,5-pin,audio,music,synthesizer,keyboard,controller,interface,input,output,io	
milestone	arrows development navigation	signpost,direction,right,east,forward,version control,waypoint	
milk	food-beverage	lactose,bottle,beverage,drink,water,diet	
milk-off	food-beverage	lactose,bottle,beverage,drink,water,diet,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,lactose free,allergy,intolerance	
minimize	design layout	collapse,fold,exit fullscreen,close,shrink	
minimize-2	arrows design layout	collapse,fold,exit fullscreen,close,shrink,arrows	
minus	development math text	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,decrease,decrement,negative,calculate,line,divider,separator,horizontal rule,hr,html,markup,markdown,---,toolbar,operator,code,coding,minimum,downgrade	
mirror-rectangular	home science	reflection,optics,glass,surface,image,physics,science,bathroom,decor,cosmetic,shiny,periscope,vanity	
mirror-round	home science	reflection,optics,glass,surface,image,physics,science,bathroom,vanity,makeup,decor,cosmetic,shiny,periscope	
monitor	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm	
monitor-activity	connectivity devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,pulse,action,motion,movement,exercise,fitness,healthcare,heart rate monitor,vital signs,vitals,emergency room,er,intensive care,hospital,defibrillator,earthquake,seismic,magnitude,richter scale,aftershock,tremor,shockwave,audio,waveform,synthesizer,synthesiser,music,heartbeat,health,performance,diagnostics,metrics,telemetry,network,observability,uptime,server,infrastructure,resource usage,system status,real-time,monitoring,dashboard	
monitor-check	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,connected,running,active	
monitor-cloud	development devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,virtual desktop,vdi,computing,remote work,monitoring,infrastructure,software as a service,saas,workstation,environment	
monitor-cog	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,executable,system,network,computing	
monitor-dot	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,running	
monitor-down	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,direction,movement,vertical,downward,downwards,south,descend,page down,download,remote,cast	
monitor-off	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,offline,disconnected,power	
monitor-pause	devices multimedia	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,suspend,hold,halt,wait,freeze,stop,break,interruption,video,movie,film,hibernate,boot	
monitor-pc	development devices gaming	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,personal computer,chassis,workstation,tower,hardware,setup,gaming	
monitor-play	devices multimedia	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,video,movie,film,boot	
monitor-smartphone	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,phone,cellphone,device,mobile,touchscreen,portable,responsive,screens,sync,cast	
monitor-speaker	connectivity devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,connect,cast,audio,sound,volume,presentation	
monitor-stop	devices multimedia	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,halt,end,terminate,finish,cancel,abort,discontinue,interrupt,break,cease,video,movie,film,shutdown	
monitor-up	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,direction,movement,vertical,upward,upwards,north,ascend,page up,upload,connect,remote,cast	
monitor-x	devices	tv,computer,desktop,screen,display,external display,screen sharing,virtual machine,vm,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,disconnected,stop,suspend	
moon	accessibility weather	dark,night	
moon-star	accessibility weather	dark,night,star	
mop	home tools	cleaning,sweeping,scrubbing,housekeeping,hygiene,sanitation,chores,swab,tidy,floor,janitor,maintenance,wash,wipe,spotless,pristine,disinfect	
mop-sparkles	home tools	cleaning,sweeping,scrubbing,housekeeping,hygiene,sanitation,chores,swab,tidy,floor,janitor,maintenance,wash,wipe,spotless,pristine,disinfect,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement	
moped	transportation	scooter,two-wheeler,commute,urban,city,courier,motorbike,moto,motorcycle,transport,vehicle,drive,ride,race,racing,trip,journey,delivery,off-road,dirt bike,trail,enduro	
mosque	buildings navigation travel	mosque,masjid,islam,muslim,ramadan,eid,prayer,worship,building,minaret,dome,architecture,faith,religion,holy,sacred,landmark,community,spiritual,tourism,map,heritage	
motorbike	transportation	moto,motorcycle,transport,vehicle,drive,ride,trip,race,racing,journey,delivery	
mound-shovel	nature tools	dig,spade,treasure,sand,pile,grain,desert,nature,dirt pile,sand pile,dirt,soil,earth,gravel,heap,stockpile,aggregate,excavation,earthworks,mine,mining,quarry,sand mine,frac sand,construction,construction site,landscaping,beach	
mountain	nature sports travel	climb,hike,rock,peak,summit,terrain,elevation,altitude,landscape,outdoors,wilderness,hiking,trekking,mountaineering,alpine,ridge,cliff	
mountain-snow	nature sports travel	climb,hike,rock,peak,summit,terrain,elevation,altitude,landscape,outdoors,wilderness,hiking,trekking,mountaineering,alpine,ridge,cliff,winter,ice,glacier,ski,skiing,snowboarding,resort,cold	
mouse	devices	device,scroll,click	
mouse-left	devices	device,scroll,click,position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis	
mouse-off	devices	device,scroll,click,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
mouse-pointer	cursors	click,select	
mouse-pointer-2	cursors	click,select	
mouse-pointer-2-off	cursors	click,select,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,pointer,mouse,cursor,arrow,navigation,selection,no-click,interaction	
mouse-pointer-ban	cursors	wait,busy,loading,blocked,frozen,freeze	
mouse-pointer-click	cursors	click,select	
mouse-right	devices	device,scroll,click,position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis	
mouth	accessibility communication medical	speech,voice,talk,speaking,taste,tasting,flavor,palate,tongue,gustatory,oral,dental,expression,communication,accessibility	
mouth-off	accessibility communication medical	speech,voice,talk,speaking,taste,tasting,flavor,palate,tongue,gustatory,oral,dental,expression,communication,accessibility,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute,silence,speechless,taste loss,flavor loss,ageusia,tasteless	
move	arrows cursors	arrows	
move-3d	design	arrows,axis,gizmo,coordinates,transform,translate	move-3-d
move-diagonal	arrows cursors	double,arrow	
move-diagonal-2	arrows cursors	double,arrow	
move-down	arrows	arrows,direction,movement,vertical,downward,downwards,south,descend,page down	
move-down-left	arrows cursors	arrows,direction,movement,diagonal,southwest,south-west,south west	
move-down-right	arrows cursors	arrows,direction,movement,diagonal,southeast,south-east,south east	
move-horizontal	arrows cursors	double,arrow	
move-left	arrows	arrows,direction,movement,horizontal,leftward,leftwards,west,back	
move-right	arrows	arrows,direction,movement,horizontal,rightward,rightwards,east,trend flat	
move-up	arrows	arrows,direction,movement,vertical,upward,upwards,north,ascend,page up	
move-up-left	arrows cursors	arrows,direction,movement,diagonal,northwest,north-west,north west	
move-up-right	arrows cursors	arrows,direction,movement,diagonal,northeast,north-east,north east	
move-vertical	arrows cursors	double,arrow	
navigation	navigation	location,travel	
navigation-off	navigation	location,travel,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
navigation-vertical	navigation	location,travel	navigation-2
navigation-vertical-off	navigation	location,travel,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	navigation-2-off
nepali-rupee	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,nepal,rupee,npr	
network	connectivity development	network,nodes,edges,links,connections,relationships,structure,topology,tree	
newspaper	communication multimedia	text,typography,typesetting,formatting,writing,lines,paragraph,news,feed,home,magazine,article,headline	
nfc	connectivity devices finance	contactless,payment,near-field communication	
nigerian-naira	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,nigeria,nigerian,ngn	
non-binary	medical people	gender,nonbinary,enby	
notebook	design education text	notepad,notes,stationery,sketchbook,moleskine,closure,strap,band,elastic,organizer,organiser,planner,diary,journal,writing,written,writer,reading,high school,university,college,academy,student,study,homework,research	
notebook-dot	notifications text	notepad,notes,stationery,sketchbook,moleskine,closure,strap,band,elastic,organizer,organiser,planner,diary,journal,writing,written,writer,reading,high school,university,college,academy,student,study,homework,research,notification,indicator,badge,pill,bullet,spot,marker,new,status,online,active,unread,current,document,file,page,paper,record,entry,notebook,note	
notebook-pen	education text	notepad,notes,stationery,sketchbook,moleskine,closure,strap,band,elastic,organizer,organiser,planner,diary,journal,writing,written,writer,reading,high school,university,college,academy,student,study,homework,research,edit,modify,update,revise,amend,create,change,write,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,noted,eraser,rubber	
notebook-tabs	account communication social	notepad,notes,stationery,sketchbook,moleskine,closure,strap,band,elastic,organizer,organiser,planner,diary,journal,writing,written,writer,reading,high school,university,college,academy,student,study,homework,research,people,family,friends,acquaintances,contacts,details,addresses,phone numbers,directory,listing,networking,alphabetical,a-z	
notebook-text	text	notepad,notes,stationery,sketchbook,moleskine,closure,strap,band,elastic,organizer,organiser,planner,diary,journal,writing,written,writer,reading,high school,university,college,academy,student,study,homework,research,text,typography,typesetting,formatting,lines,paragraph,pages,paper,write,opened,docs,wiki,knowledge base	
notepad-text	education text	text,typography,typesetting,formatting,writing,lines,paragraph,notebook,notes,pages,paper,stationery,sketchbook,organizer,organiser,planner,diary,journal,write,written,reading,high school,university,college,academy,student,study,homework,research,opened	
notepad-text-dashed	education text	text,typography,typesetting,formatting,writing,lines,paragraph,notebook,notes,pages,paper,stationery,sketchbook,organizer,organiser,planner,diary,journal,write,written,reading,high school,university,college,academy,student,study,homework,research,opened,dashed,dotted,broken line,draft,template	
numbers	letters-digits math text	digit,number,numeral,numeric,numerical,123,digits,counting,quantity,math,sequence,integer	
nut	food-beverage	hazelnut,acorn,food,diet	
nut-off	food-beverage	hazelnut,acorn,food,diet,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,allergy,intolerance	
octagon	shapes	stop,shape	
octagon-exclamation-point	notifications shapes	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol	alert-octagon octagon-alert
octagon-minus	transportation	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,stop,forbidden,decrease,traffic,halt,restricted	
octagon-pause	multimedia shapes	suspend,hold,halt,wait,freeze,stop,break,interruption,music,audio	pause-octagon
octagon-x	notifications	x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,stop,alert,warning,math	x-octagon
omega	letters-digits math science text	alphabet,character,text,font,typography,greek,symbol,mathematics,education,physics,engineering,ohms,electrical resistance,angular frequency,dynamical systems,astronomy,constellations,philosophy	
opacity	design photography	opacity,opaque,transparency,visibility,fade,lens,glass,blur,filter,clear,mask,cover,gradient	
option	development	keyboard,key,mac,alt,button	
orbit	science	planet,space,physics,satellites,moons	
origami	animals design	paper,bird	
package	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product	
package-2	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product	
package-arrow-bend-up-left	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,direction,movement,horizontal,leftward,leftwards,west,diagonal,northwest,north-west,north west,shipment,move,framed,returned,back,send back,refund,exchange,reverse,revert,undo,return,parcel,return shipping,reverse logistics,restocking,return merchandise authorization,rma	
package-check	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,delivered	
package-minus	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
package-open	development files logistics	box,container,storage,unpack,unarchive,unzip,opened,delivered	
package-pen	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	
package-plus	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,plus,add,new,create,+,increase,increment,extra,insert,addition,added,install,installation	
package-question-mark	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,unresolved,placeholder,pending,lost,dependency	
package-search	development files logistics	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,product process	
package-x	development files	box,container,storage,sealed,delivery,undelivered,unopened,packed,archive,zip,module,shipping,recipient,inventory,logistics,tracking,order,product,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
paint-bucket	design tools	fill,paint,bucket,color,colour	
paint-gun	tools	spray,airbrush,aerosol,painter,tool,diy,automotive,finishing,coating,color,colour,painting,sprayer,spraying,varnish,lacquer,enamel,pneumatic	
paint-roller	design home tools	brush,color,colour,decoration,diy	
paintbrush	design home photography text tools	brush,paintbrush,design,color,colour,decoration,diy	
paintbrush-vertical	design home photography text tools	brush,paintbrush,design,color,colour,decoration,diy	paintbrush-2
palette	design photography	colors,colours,theme,scheme,paint,watercolor,watercolour,artist	
panda	animals	animal,wildlife,bear,zoo,bamboo	
panel-bottom	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,drawer,dock	
panel-bottom-close	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,drawer,dock,direction,movement,downward,downwards,south,descend,page down,hide,chevron,down	
panel-bottom-dashed	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,drawer,dock,dashed,dotted,broken line,show,reveal,padding,margin,guide,layout,bleed	panel-bottom-inactive
panel-bottom-open	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,drawer,dock,direction,movement,upward,upwards,north,ascend,page up,show,reveal,chevron,up	
panel-left	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,primary,drawer	sidebar
panel-left-close	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,primary,drawer,direction,movement,leftward,leftwards,west,hide,chevron,<	sidebar-close
panel-left-dashed	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,primary,drawer,dashed,dotted,broken line,sidebar,show,reveal,padding,margin,guide,layout,bleed	panel-left-inactive
panel-left-open	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,primary,drawer,direction,movement,rightward,rightwards,east,show,reveal,chevron,right,>	sidebar-open
panel-left-right-dashed	layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,primary,drawer,right,right edge,rightmost,right side,dashed,dotted,broken line,sidebar,show,reveal,padding,margin,guide,layout,vertical,bleed	
panel-right	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,sidebar,secondary,drawer	
panel-right-close	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,sidebar,secondary,drawer,direction,movement,rightward,rightwards,east,hide,chevron,>	
panel-right-dashed	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,sidebar,secondary,drawer,dashed,dotted,broken line,show,reveal,padding,margin,guide,layout,bleed	panel-right-inactive
panel-right-open	layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,sidebar,secondary,drawer,direction,movement,leftward,leftwards,west,show,reveal,chevron,left,<	
panel-top	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,drawer,browser,webpage	
panel-top-bottom-dashed	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,drawer,browser,webpage,bottom,bottommost,bottom edge,lower edge,lower,below,dashed,dotted,broken line,sidebar,primary,show,reveal,padding,margin,guide,layout,horizontal,bleed	
panel-top-close	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,drawer,browser,webpage,direction,movement,upward,upwards,north,ascend,page up,menu bar,hide,chevron,up	
panel-top-dashed	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,drawer,browser,webpage,dashed,dotted,broken line,menu bar,show,reveal,padding,margin,guide,layout,bleed	panel-top-inactive
panel-top-open	layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,drawer,browser,webpage,direction,movement,downward,downwards,south,descend,page down,menu bar,show,reveal,chevron,down	
panels-left-bottom	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,drawers,sidebar,primary	
panels-right-bottom	layout	position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,drawers,sidebar,secondary	
panels-top-left	design development layout	position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,menu bar,sidebar,primary,drawers,window,webpage,projects,overview	layout
paper-bag	food-beverage shopping	storage,package,lunch,takeout,eco-friendly,kraft,retail,doggy bag	
paperclip	files mail	attachment,file	
parallelogram	math shapes	shape,quadrilateral,math,skew,shear,slant,oblique,transform,geometry,flowchart,diagram,input,output	
parasol	travel weather	umbrella,sunshade,beach,shade,sun,protection,cover,canopy,garden,outdoors,resort,travel,vacation,holiday,summer,apparel,accessory,sunbathing,relax,tropical	
parentheses	development math	code,token,parenthesis,parens,brackets,parameters,arguments,args,input,call,math,formula,function,(,)	
park	nature navigation travel	nature,green,trees,landscape,rest,walk,leisure,environment,tree,bench,outdoors,recreation	
parking-meter	navigation transportation	driving,car park,pay,sidewalk,pavement	
party-popper	emoji	emoji,congratulations,celebration,party,tada,🎉,🎊,excitement,exciting,excites,confetti,welcome	
pause	multimedia	suspend,hold,halt,wait,freeze,stop,break,interruption,music	
paw-print	animals	pets,vets,veterinarian,domesticated,cat,dog,bear	
pc-case	devices gaming	personal computer,computer,chassis,workstation,tower,hardware,setup,gaming	
pen	design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,biro,ink,marker,felt tip,stationery,artist	edit-2
pen-line	design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,biro,ink,marker,felt tip,stationery,artist	edit-3
pen-off	design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,biro,ink,marker,felt tip,stationery,artist,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,non-editable,locked,read-only,unmodifiable,frozen	
pen-tool	cursors design	vector,drawing,path	
pencil	cursors design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,rubber,stationery,artist	
pencil-line	design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,rubber,stationery,artist,biro,ink,marker,felt tip	
pencil-off	cursors design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,rubber,stationery,artist,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,non-editable,locked,read-only,unmodifiable,frozen	
pencil-ruler	design education layout tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,rubber,stationery,artist,measurements,centimeters,cm,millimeters,mm,metre,foot,feet,inches,units,size,length,width,height,dimensions,depth,breadth,extent	
pencil-sparkles	ai cursors design text tools	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,rubber,stationery,artist,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,tools,wizard,magician	
pentagon	shapes	shape	
percent	development finance math shopping	discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,modulo,modulus,remainder	
perfume-bottle	shopping	eau de parfum,eau de toilette,essence,aftershave,cologne,aroma,fragrance,smell,scent,bouquet,gift,duty free,spray,puff,atomizer,mist,beauty,skincare,cosmetics	
person	accessibility medical people	people,human,body,stick figure,upright,posture,stance,idle,activity,accessibility,passenger	
person-arms-spread	accessibility people	people,human,body,stick figure,accessibility,inclusion,universal,stretching,posture,balance,anatomy,measurements	person-standing
person-cycling	people sports transportation	people,human,body,stick figure,bicycle,bike,cyclist,ride,pedal,race,road race,track,velodrome,bmx,mountain bike,time trial,triathlon,olympics,athlete,commute,transport,trip,exercise,fitness,bicycling,bicyclist,biking,rider	bike
person-ellipse	navigation people travel	people,human,body,stick figure,street view,street,panorama,panoramic,360,maps,location,navigation,viewpoint,virtual tour,street-level,360-degree,immersive,exploration	
person-height	medical people shopping	people,human,body,stick figure,measurement,stature,tall,short,growth,ruler,scale,sizing,centimeters,cm,feet,inches,bmi,anthropometry,body measurements,body mass index	
person-running	people sports	people,human,body,stick figure,run,jogging,jog,sprint,marathon,athletics,track,relay,triathlon,olympics,race,pace,exercise,fitness,cardio,athlete,runner,cross-country,endurance,road running,treadmill	
person-sitting	medical people transportation	people,human,body,stick figure,seated,seat,chair,rest,sedentary,posture,ergonomics,passenger,waiting,sit,sitter,occupant	
person-swimming	people sports	people,human,body,stick figure,swim,swimmer,pool,water,aquatic,freestyle,backstroke,breaststroke,butterfly,medley,open water,triathlon,olympics,laps,exercise,fitness	
person-walking	navigation people sports transportation	people,human,body,stick figure,walk,pedestrian,steps,stroll,hike,hiking,footpath,fitness,exercise,ambulation,trekking,trail,outdoors	
person-walking-cane	accessibility people transportation	people,human,body,stick figure,white cane,blind,blindness,low vision,visual impairment,accessibility,orientation,mobility,independence,pedestrian,tactile,guidance,mobility aid,wayfinding,vision loss,visually impaired	
person-walking-stick	accessibility medical people travel	people,human,body,stick figure,cane,support,balance,assistance,assisted,rehabilitation,physiotherapy,accessibility,disability,mobility,mobility aid,walking aid,limited mobility	
person-wheelchair	accessibility medical people transportation	people,human,body,stick figure,accessibility,accessible,disability,disabled,seating,parking,ramp,assistance	
person-wheelchair-mobility	accessibility medical people transportation	people,human,body,stick figure,accessibility,accessible,disability,disabled,dda,independence,active,adaptive,adaptive sports,propulsion	accessibility
persons-holding-hands	people social	people,human,body,stick figure,together,pair,couple,relationship,friendship,companionship,partnership,family,community,support,unity,connection,solidarity,togetherness,bond,cooperation	
phi	letters-digits math science	alphabet,character,text,font,typography,math,golden-ratio,symbol,greek,letter,constant,flux,magnetic-flux	
philippine-peso	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization,peso,php	
phone	communication connectivity devices	call	
phone-call	communication connectivity devices	ring	
phone-forwarded	communication connectivity devices	call	
phone-incoming	communication connectivity devices	call	
phone-log	communication connectivity devices	call,telephone,communication,mobile,device,contact,history,data,information	
phone-missed	communication connectivity devices	call	
phone-off	communication connectivity devices	call,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute	
phone-outgoing	communication connectivity devices	call	
pi	development letters-digits math	alphabet,character,text,font,typography,constant,code,coding,programming,symbol,trigonometry,geometry,formula	
piano	devices multimedia	music,audio,sound,noise,notes,chord,keys,octave,acoustic,instrument,play,pianist,performance,concert	
pickaxe	gaming tools	mining,mine,land worker,extraction,labor,construction,progress,advancement,crafting,building,creation	
picture-in-picture	multimedia	display,play,video,pop out,always on top,window,inset,multitask	
picture-in-picture-2	multimedia	display,play,video,pop out,always on top,window,inset,multitask	
piggy-bank	finance	money,savings,budget	
pilcrow	text	paragraph,mark,paraph,blind,typography,type,text,prose,symbol	
pilcrow-left	text	paragraph,mark,paraph,blind,typography,type,text,prose,symbol,direction,movement,horizontal,leftward,leftwards,west	
pilcrow-right	text	paragraph,mark,paraph,blind,typography,type,text,prose,symbol,direction,movement,horizontal,rightward,rightwards,east	
pill	medical	medicine,medication,drug,prescription,tablet,pharmacy,sick,illness	
pill-bottle	medical	medicine,medication,drug,prescription,tablet,pharmacy,sick,illness,supplement,vitamin,capsule,jar,container,healthcare,pharmaceutical	
pin	navigation	save,map,lock,fix	
pin-off	navigation	save,map,lock,fix,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unpin,unlock,unfix,unsave,remove	
pipette	design science	eye dropper,color picker,lab,chemistry	
pizza	food-beverage	pie,quiche,food	
plane	navigation transportation travel	plane,trip,airplane	
plane-landing	transportation travel	plane,trip,airplane,arrival,landing	
plane-off	navigation transportation travel	plane,trip,airplane	
plane-takeoff	transportation travel	plane,trip,airplane,departure,takeoff	
plant-pot	home nature	plant,leaf,nature,pot,houseplant,gardening,planter,decor,indoor	
play	multimedia	start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,music,audio,video	
play-off	multimedia	start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,music,audio,video,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
playing-card	gaming	deck,draw,deal,shuffle,chance,random,selection,tabletop,flashcard,study,learning,prompt,icebreaker,conversation,collectible,trading,poker,casino,game,gambling,suit	
playing-cards	gaming	deck,stack,shuffle,deal,draw,hand,tabletop,planning poker,scrum,agile,estimation,estimate,flashcards,study,learning,collectible,collection,trading,poker,casino,game,gambling,suit	
playing-cards-fan	gaming social	deck,stack,shuffle,deal,draw,hand,tabletop,planning poker,scrum,agile,estimation,estimate,flashcards,study,learning,collectible,collection,trading,poker,casino,game,gambling,suit,fan,spread,dealt,prompt,icebreaker,conversation	
plug	connectivity devices	electricity,energy,electronics,socket,outlet,power,voltage,current,charger	
plug-2	connectivity devices	electricity,energy,electronics,socket,outlet,power,voltage,current,charger	
plug-zap	devices	electricity,energy,electronics,socket,outlet,power,voltage,current,charger,flash,camera,lightning,quick,thunder,thunderbolt,charge,charging,battery,connect	plug-zap-2
plus	cursors development math	plus,add,new,create,+,increase,increment,extra,insert,addition,added,positive,calculate,toolbar,crosshair,aim,target,scope,sight,reticule,maximum,upgrade	
pocket-knife	tools	swiss army knife,penknife,multi-tool,multitask,blade,cutter,gadget,corkscrew	
podium	gaming sports	digit,number,numeral,numeric,numerical,award,stage,winner,celebration,performance,medal,success,achievement,highlight,ranking,winning,place,placing,leaderboard,first,second,third,gold,silver,bronze	
pointer	cursors	mouse,hand,finger,point,pointing,index finger,tap,touch,click,select	
pointer-off	cursors	mouse,hand,finger,point,pointing,index finger,tap,touch,click,select,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
popcorn	food-beverage multimedia	cinema,movies,films,salted,sweet,sugar,candy,snack	
popsicle	food-beverage	ice lolly,ice cream,sweet,food	
pound-sterling	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
power	devices	on,off,device,switch,toggle,binary,boolean,reboot,restart,button,keyboard,troubleshoot,quit	
power-off	devices	on,off,device,switch,toggle,binary,boolean,reboot,restart,button,keyboard,troubleshoot,quit,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
presentation	communication design education multimedia	screen,whiteboard,marker pens,markers,blackboard,chalk,easel,school,learning,lesson,office,meeting,project,planning,ppt,pptx,powerpoint,slides	
printer	devices	fax,office,device	
printer-3d	devices tools	model,hardware,technology,device,factory,manufacturing,art,extruder,stl,obj,step,additive,fabrication,rapid prototype,layer,filament,nozzle,maker,machine	printer-3-d
printer-check	devices	fax,office,device,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,printed	
printer-x	devices	fax,office,device,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
projector	communication devices multimedia	cinema,film,movie,home video,presentation,slideshow,office,meeting,project,planning	
proportions	design devices layout photography	screens,sizes,rotate,rotation,adjust,aspect ratio,16:9,widescreen,4:3,resolution,responsive,mobile,desktop,dimensions,monitor,orientation,portrait,landscape	
puzzle	development gaming	component,module,part,piece	
pyramid	math shapes travel	prism,triangle,triangular,hierarchy,structure,geometry,ancient,egyptian,landmark,tourism	
qr-code	development social	barcode,scan,link,url,information,digital	
question-mark	notifications text	help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol	
quote	text	quotation	
rabbit	animals	animal,rodent,pet,pest,bunny,hare,fast,speed,hop	
radar	communication navigation security	scan,sonar,detect,find,locate	
radiation	science	radioactive,nuclear,fallout,waste,atomic,physics,particle,element,molecule	
radical	development math	calculate,formula,math,operator,root,square,symbol	
radio	connectivity devices multimedia	signal,broadcast,connectivity,live,frequency	
radio-off	connectivity devices multimedia	signal,broadcast,connectivity,live,frequency,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
radio-receiver	devices multimedia	device,music,connect	
radio-tower	connectivity devices multimedia	signal,broadcast,connectivity,live,frequency	
radius	design math shapes tools	shape,circle,geometry,trigonometry,radii,calculate,measure,size	
rainbow	weather	colors,colours,spectrum,light,prism,arc,clear,sunshine	
rat	animals	mouse,mice,gerbil,rodent,pet,pest,plague,disease	
ratio	design layout photography	screens,sizes,rotate,rotation,adjust,aspect ratio,proportions,16:9,widescreen,4:3,resolution,responsive,mobile,desktop,dimensions,monitor,orientation,portrait,landscape	
receipt	finance shopping	bill,voucher,slip,check,counterfoil,currency,dollar,usd,\$,cashier	
receipt-text	finance shopping	bill,voucher,slip,check,counterfoil,currency,dollar,usd,\$,cashier,text,typography,typesetting,formatting,writing,lines,paragraph,details,small print,terms,conditions,contract	
rectangle-circle	development text	compose,keyboard,key,button	
rectangle-ellipsis	development text	login,password,authenticate,2fa,field,fill,ellipsis,et cetera,etc,loader,loading,progress,pending,throbber,menu,options,operator,code,spread,rest,more,further,extra,overflow,dots,…,...	form-input
rectangle-goggles	devices gaming multimedia	vr,virtual,augmented,reality,headset,goggles	
rectangle-horizontal	design shapes	rectangle,aspect ratio,16:9,horizontal,shape,widget,card,panel,banner,block,frame,artboard,slide,landscape	
rectangle-horizontal-play	arrows multimedia	music,video,start,movie	rectangle-landscape-play
rectangle-horizontal-plus	development math text tools	rectangle,aspect ratio,16:9,horizontal,shape,widget,card,panel,banner,block,frame,artboard,slide,landscape,plus,add,new,create,+,increase,increment,extra,insert,addition,added,positive,button	
rectangle-vertical	design shapes	rectangle,aspect ratio,9:16,vertical,shape	
rectangle-vertical-arrow-down	connectivity devices	import,export,save,pull,install,installation,rectangle,aspect ratio,9:16,vertical,shape,direction,movement,downward,downwards,south,descend,page down,smartphone,cellphone,mobile,iphone,app,file,application	
recycle	sustainability	sustainability,salvage,arrows	
redo	arrows text	undo,rerun,history	
redo-2	arrows text	undo,rerun,history	
redo-dot	arrows text	undo,rerun,history,redo,step,over,forward	
refresh-ccw	arrows	synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,arrows,rotate,circular	
refresh-ccw-dot	arrows development	synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,arrows,rotate,circular,issue,code,coding,version control	
refresh-cw	arrows	synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,rotate,arrows,circular	
refresh-cw-off	arrows	synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,rotate,arrows,circular,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,no,stop,error,disconnect,ignore	
refrigerator	food-beverage home	fridge,freezer,cooler,icebox,chiller,cold storage	
regex	development text	search,text,code	
remove-formatting	text	alphabet,character,text,font,typography,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,format,x,times	
repeat	arrows multimedia	loop,arrows	
repeat-1	arrows multimedia	digit,number,numeral,numeric,numerical,replay	
repeat-2	arrows multimedia social	loop,arrows,retweet,repost,share,repeat	
repeat-off	arrows multimedia	loop,arrows,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,recurring,again	
replace	text	search,substitute,swap,change	
replace-all	text	search,substitute,swap,change	
reply	mail	email	
reply-all	mail	email	
rewind	arrows multimedia	music	
ribbon	emoji medical social	awareness,strip,band,tape,strap,cordon	
road	navigation transportation	road,street,highway,route,path,transport,traffic,drive,map	
robot-arm	science tools	mechanical,automation,factory,manufacture,technology,cyborg,industrial,hardware,machinery	
robot-vacuum	devices home	appliance,cleaning,household,housekeeping,tool,maintenance,sweeping,hygiene,chores,automation,smart home,device,floor,dust,debris,navigation,sensor	
rocket	development gaming	release,boost,launch,space,version,deploy,deployment	
rocking-chair	home	chair,furniture,seat,comfort,relax	
roller-coaster	navigation travel	attraction,entertainment,amusement park,theme park,funfair	
rose	nature social	roses,thorns,petals,plant,stem,leaves,spring,bloom,blossom,gardening,botanical,flora,florist,bouquet,bunch,gift,date,romance,romantic,valentines day,special occasion	
rotate-3d	design	gizmo,transform,orientation,orbit,axis	rotate-3-d
rotate-ccw	arrows design photography	arrow,left,counter-clockwise,restart,reload,rerun,refresh,backup,undo,replay,redo,retry,rewind,reverse	
rotate-ccw-clock	arrows time	arrow,left,counter-clockwise,restart,reload,rerun,refresh,backup,undo,replay,redo,retry,rewind,reverse,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,timeline,version,time machine,ccw,changelog,release notes	history
rotate-ccw-key	account security	arrow,left,counter-clockwise,restart,reload,rerun,refresh,backup,undo,replay,redo,retry,rewind,reverse,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,change	
rotate-ccw-square	arrows design photography	arrow,left,counter-clockwise,restart,reload,rerun,refresh,backup,undo,replay,redo,retry,rewind,reverse,rotate,image,90,45,degrees,°	
rotate-cw	arrows design photography	arrow,right,clockwise,refresh,reload,rerun,redo	
rotate-cw-clock	arrows time	arrow,right,clockwise,refresh,reload,rerun,redo,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,modify,edit,sync,renew,revision,settings,adjust,upgrade,timeline,version,time machine,backup,synchronize,circular,cycle,update	
rotate-cw-fading-clock	time	arrow,right,clockwise,refresh,reload,rerun,redo,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,waiting,hourglass,loading,pause	
rotate-cw-square	arrows design photography	arrow,right,clockwise,refresh,reload,rerun,redo,rotate,image,90,45,degrees,°	
route	logistics navigation	path,journey,planner,points,stops,stations,direction,right,flow,reroute,detour,navigate,forward,auto,map,waypoint,gps,turn,location,directional	
route-arrow-right	arrows logistics navigation	path,journey,planner,points,stops,stations,direction,right,flow,reroute,detour,navigate,forward,auto,map,waypoint,gps,turn,location,directional,movement,horizontal,rightward,rightwards,east,one-way,arrow	
route-off	logistics navigation	path,journey,planner,points,stops,stations,direction,right,flow,reroute,detour,navigate,forward,auto,map,waypoint,gps,turn,location,directional,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,reset,clear,closed	
router	connectivity devices home	computer,server,cloud	
rows-2	design layout text	lines,list,queue,preview,panel,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawer	rows
rows-2-plus-bottom	design layout text	lines,list,queue,preview,panel,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawer,plus,add,new,create,+,increase,increment,extra,insert,addition,added,position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,block,y,y-axis	
rows-2-plus-top	design layout text	lines,list,queue,preview,panel,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawer,plus,add,new,create,+,increase,increment,extra,insert,addition,added,position,placement,top,topmost,top edge,upper edge,upper,above,block,y,y-axis	
rows-3	design layout text	lines,list,queue,preview,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawers	panels-top-bottom
rows-4	design layout text	lines,list,queue,preview,paragraphs,parallel,series,split,vertical,horizontal,half,center,middle,even,drawers,grill	
rss	development social	feed,subscribe,news,updates,notifications,content,blog,articles,broadcast,syndication,reader,channels,posts,publishing,digest,alert,following,inbox,newsletter,weblog,podcast	
rugby-ball	gaming sports	rugby,american football,goal,sport,american,gridiron,pigskin,quarterback,touchdown,kick,team,score,super bowl,nfl,pitch,bounce	
ruler	design education layout math tools	measurements,centimeters,cm,millimeters,mm,metre,foot,feet,inches,units,size,length,width,height,dimensions,depth,breadth,extent,stationery	
ruler-dimension-line	design education layout math tools	measurements,centimeters,cm,millimeters,mm,metre,foot,feet,inches,units,size,length,width,height,dimensions,depth,breadth,extent,stationery	
russian-ruble	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
sailboat	transportation travel	ship,boat,harbor,harbour,dock	
salad	food-beverage	food,vegetarian,dish,restaurant,course,meal,side,vegetables,health	
sandwich	food-beverage	food,snack,dish,restaurant,lunch,meal	
satellite	connectivity science	space station,orbit,transmitter	
satellite-dish	connectivity devices multimedia	antenna,receiver,dish aerial,saucer,communication,broadcast,signal	
saudi-riyal	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
save	files	floppy disk	
save-all	files	floppy disk,floppy disks,copy	
save-check	files	floppy disk,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,save,save-check,floppy-disk,saved,save-success	
save-off	files	floppy disk,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unsalvageable	
save-pen	files	floppy disk,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,directory	
save-plus	files	floppy disk,plus,add,new,create,+,increase,increment,extra,insert,addition,added,save,update	
scale	finance science	balance,legal,license,right,rule,law,justice,weight,measure,compare,judge,fair,ethics,decision	
scale-3d	design	gizmo,transform,size,axis	scale-3-d
scaling	design	scale,resize,design	
scan	devices photography security shopping	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed	
scan-barcode	devices logistics shopping	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,till,cart,transaction,purchase,buy,product,packaging,retail,consumer	
scan-box	design devices shopping	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,3d,object detection,object recognition,tracking,spatial computing,capture,cube,bounding box,shape,lidar,depth,scanning,mapping,placement	
scan-eye	account photography security	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,preview,zoom,expand,fullscreen,gallery,image,watch,retina,biometric,identification,authentication,access,login	
scan-face	account devices security	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,face,biometric,identification,authentication,2fa,access,login	
scan-heart	medical	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,favorite,favourite,like,love,save,wishlist,reaction,health,heart rate,pulse,monitoring,healthiness,screening	
scan-line	devices shopping	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,till,cart,transaction,purchase,buy,product,packaging,retail,consumer	
scan-qr-code	account devices security shopping	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,scan,qr code,url,information,digital,scanner	
scan-search	accessibility multimedia photography	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,zoom,inspection,visual search,loupe,preview,expand,fullscreen,gallery,image	
scan-square	design photography	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,scan,detect,recognition,object,viewfinder,capture,shape,scanner,overlay,crop,marker	
scan-text	devices text	qr-code,barcode,checkout,augmented reality,ar,target,surveillance,camera,lens,focus,frame,select,box,boundary,bounds,area,square,dashed,text,typography,typesetting,formatting,writing,lines,paragraph,recognition,read,translate,copy	
school	buildings education navigation	building,education,childhood,university,learning,campus,scholar,student,lecture,degree,course,academia,study,knowledge,classroom,research,diploma,graduation,professor,tutorial,homework,assignment,exam	
scissors	design text tools	cut,snip,chop,stationery,crafts	
scissors-line-dashed	design tools	cut,snip,chop,stationery,crafts,dashed,dotted,broken line,cut here,along,instructions,diagram	
scooter	transportation	vehicle,drive,trip,journey,transport,electric,ride,urban,commute,speed	
scratch-blocks	development education	code,blocks,scratch,turbowarp,mistwarp,visual programming,block-based,drag-and-drop,editor,education,learning,programming,kids,integration	
screen-share	communication connectivity devices	host,desktop,monitor	
screen-share-off	communication connectivity devices	host,desktop,monitor,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,disconnect	
screw	tools	fastener,hardware,bolt,screwdriver,repair,assembly,diy,flathead	
screwdriver	tools	tool,hardware,repair,screw,flathead,phillips,diy,fix,maintenance,construction,fastener,fastening,assembly,workshop,mechanic,furniture	
scroll	development gaming text	paper,log,scripture,document,notes,parchment,list,long,script,story,code,coding	
scroll-text	development gaming text	paper,log,scripture,document,notes,parchment,list,long,script,story,code,coding,text,typography,typesetting,formatting,writing,lines,paragraph,changelog,release notes	
search	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge	
search-check	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,found	
search-code	development text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,coding,programming,development,developer,dev,grep,chevrons,<>	
search-exclamation-point	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,stop,anomaly	search-alert
search-plus	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,plus,add,new,create,+,increase,increment,extra,insert,addition,added,quick add,duplicate,upsert	
search-slash	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,stop,clear,cancel,abort,/	
search-sparkles	ai text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,semantic	
search-x	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,enlarge,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,stop,404,not found,page not found	
section	text	mark,typography,punctuation,legal,type,text,prose,symbol	
send	communication mail	email,message,mail,paper airplane,paper aeroplane,submit,invite,invitation	
send-horizontal	communication mail	email,message,mail,paper airplane,paper aeroplane,submit,invite,invitation	send-horizonal
send-to-back	design layout	bring,send,move,under,back,backwards,overlap,layer,order	
separator-horizontal	arrows layout text	move,split	
separator-vertical	arrows layout text	move,split	
server	development devices	cloud,storage	
server-cog	development devices	cloud,storage,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,computing	
server-crash	development devices	cloud,storage,problem,error	
server-nas	development devices files	cloud,storage,network,server,backup,raid,files,sharing,disk,hardware,lan	
server-off	development devices	cloud,storage,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
server-plus	development devices	cloud,storage,plus,add,new,create,+,increase,increment,extra,insert,addition,added,computing	
settings	account	cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools	
settings-2	account	cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,slider	
shapes	gaming shapes	triangle,equilateral,square,circle,classification,different,collection,toy,blocks,learning	
share	social	network,connections	
share-2	social	network,connections	
sheet	files text	spreadsheets,table,excel,csv,xls,xlsx	
shell	animals development nature travel	beach,sand,holiday,sea life,fossil,ammonite,biology,ocean,terminal,command line,session,bash,zsh,roll,wrap,chewing gum,bubble gum,sweet,sugar,hosepipe,carpet,string,spiral,spinner,hypnotise,hypnosis	
shelving-unit	home	ledge,rack,storage,inventory,furniture,sill,shelves,shelf,organize,display,store,arrange,unit,cabinet,fixture,retail,warehouse	
shield	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout	
shield-arrow-right-enter	account connectivity security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,private endpoint,private link,secure access,zero trust,inbound,firewall,sign in	
shield-ban	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,off,disable,hide,restricted,turn off,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unshielded,insecure,unsecured,unsafe,unprotected,unguarded,unarmored,unarmoured,defenseless,defenceless,undefended,stopped,intercepted,interception,saved,thwarted,unprevented,detected,scanned,found,exploit,vulnerability,vulnerable,weakness,infection,infected,compromised,data leak,audited,unverified,uncertified,error,attacked,damaged,injured,hit,expired,eliminated	
shield-check	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,secured,guarded,defended,blocked,prevented,active,activated,scanned,found,audited,certification,certified,tested,passed,qualified,cleared,cleaned,disinfected,uninfected,checked,insurance,guarantee,warranty	
shield-cog	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools	
shield-cog-corner	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,shield cog	
shield-ellipsis	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,securing,protecting,guarding,armoring,armouring,defending,blocking,preventing,detecting,scanning,finding,auditing,verifying,upgrading,loader,loading,throbber,progress,dots,more,etc,...,…	
shield-exclamation-point	account development gaming notifications security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,unshielded,insecure,unsecured,unsafe,unprotected,unguarded,unarmored,unarmoured,defenseless,defenceless,undefended,blocked,stopped,intercepted,interception,saved,thwarted,unprevented,detected,scanned,found,exploit,vulnerability,vulnerable,weakness,infection,infected,compromised,data leak,audited,unverified,uncertified,emergency,attention,alarm,attacked,damaged,injured,hit,expired,disabled,inactive	shield-alert
shield-half	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,logo,sigil,flag,team,faction,fraternity,university,college,academy,school,education,uniform,ranking	
shield-house	connectivity development home security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,property,household,connectivity,building,residence	
shield-keyhole	account development security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout	
shield-lock	account security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,lock,padlock,private,password,restricted,encrypted,authorization,read-only,blocked,locked,authentication,credentials,data protection,encryption,login,ssl,tls,two-factor authentication,vpn	
shield-minus	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unshield,unsecure,unguard,unblock,clean,disinfect,patch,fix,stop,relax,weakened,damaged,hit,unarm,disable,deactivate,decommission,downgraded,minimum	
shield-off	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,off,disable,hide,restricted,turn off,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,unshielded,insecure,unsecured,unsafe,unprotected,unguarded,unarmored,unarmoured,defenseless,defenceless,undefended,interception,unprevented,undetected,exploit,vulnerability,vulnerable,weakness,infected,infection,compromised,data leak,unaudited,unverified,error,damaged,injured,hit,expired,eliminated	
shield-plus	account development gaming medical security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,plus,add,new,create,+,increase,increment,extra,insert,addition,added,professional,enterprise,full,maximum,upgraded,ultra,activate,enable,medic	
shield-question-mark	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,unshielded,insecure,unsecured,unsafe,unprotected,unguarded,unarmored,unarmoured,defenseless,defenceless,undefended,unprevented,undetected,exploit,vulnerability,vulnerable,weakness,infection,compromised,data leak,unverified,uncertified,inactive	shield-question
shield-user	account development security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	
shield-x	account development gaming security	shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,armored,armoured,block,threat,antivirus,vigilance,vigilant,detection,scan,find,strength,strong,tough,invincible,invincibility,invulnerable,undamaged,audit,admin,verification,crest,bravery,knight,foot soldier,infantry,trooper,pawn,battle,war,military,army,cadet,scout,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,unshielded,insecure,unsecured,unsafe,unprotected,unguarded,unarmored,unarmoured,defenseless,defenceless,undefended,blocked,stopped,intercepted,interception,saved,thwarted,prevented,detected,scanned,found,exploit,vulnerability,vulnerable,weakness,infection,infected,compromised,data leak,audited,unverified,inactive,wrong,false,attacked,damaged,injured,hit,dead,deceased,expired,eliminated,exterminated	shield-close
ship	navigation transportation travel	boat,knots,nautical mile,maritime,sailing,yacht,cruise,ocean liner,tanker,vessel,navy,trip,releases	
ship-cargo	logistics navigation transportation travel	boat,knots,nautical mile,maritime,sailing,yacht,cruise,ocean liner,tanker,vessel,navy,trip,releases,cargo,container,freighter,freight,shipping,port,harbor,dock,logistics,import,export	
ship-wheel	navigation transportation travel	boat,knots,nautical mile,maritime,sailing,yacht,cruise,ocean liner,tanker,vessel,navy,trip,releases,steering,rudder	
shirt	shopping	t-shirt,shopping,store,clothing,clothes	
shopping-bag	shopping	ecommerce,cart,purchase,store	
shopping-basket	shopping	cart,e-commerce,store,purchase,products,items,ingredients	
shopping-cart	shopping	trolley,cart,basket,e-commerce,store,purchase,products,items,ingredients	
shopping-cart-minus	shopping	trolley,cart,basket,e-commerce,store,purchase,products,items,ingredients,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,ecommerce,checkout,order,retail,decrease,quantity	
shopping-cart-plus	shopping	trolley,cart,basket,e-commerce,store,purchase,products,items,ingredients,plus,add,new,create,+,increase,increment,extra,insert,addition,added,ecommerce,checkout,order,retail,quantity,buy	
shovel	gaming nature tools	dig,spade,treasure	
shower-head	home travel	shower,bath,bathroom,amenities,services	
shredder	files security	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,file,paper,tear,cut,destroy,document,destruction,secure,security,confidential,data,trash,dispose,disposal,information,waste,permanent	
shrimp	animals food-beverage	seafood,shellfish,crustacean,prawn,scallop,whelk,arthropod,littleneck,quahog,marine,creature,fisherman,ocean,fresh,cuisine,marine-life	
shrimp-off	animals food-beverage	seafood,shellfish,crustacean,prawn,scallop,whelk,arthropod,littleneck,quahog,marine,creature,fisherman,ocean,fresh,cuisine,marine-life,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,allergy,intolerance,diet	
shrink	arrows layout	collapse,fold,scale,fullscreen	
shrub	nature	forest,undergrowth,park,nature	
shuffle	arrows multimedia	music,random,reorder	
shuttlecock	gaming sports	badminton,birdie,feather,racket,racquet,net,sports,equipment	
sigma	letters-digits math science text	alphabet,character,text,font,typography,sum,calculate,formula,math,enumeration,enumerate	
signal	connectivity	connection,wireless,gsm,phone,2g,3g,4g,5g	
signal-high	connectivity	connection,wireless,gsm,phone,2g,3g,4g,5g	
signal-low	connectivity	connection,wireless,gsm,phone,2g,3g,4g,5g	
signal-medium	connectivity	connection,wireless,gsm,phone,2g,3g,4g,5g	
signal-zero	connectivity	connection,wireless,gsm,phone,2g,3g,4g,5g,lost	
signature	text	text,format,input,contract,autograph,handwriting,sign,cursive,ink,scribble,authorize,personal,agreement,legal,document,identity,authentic,approval,verification,unique	
signpost	arrows navigation	navigation,direction,arrow,wayfinding,guide,location,pointer,route,indicator,marker,bidirectional,left,right,east,west,milestone,checkpoint	
signpost-big	arrows navigation	navigation,direction,arrow,wayfinding,guide,location,pointer,route,indicator,marker,bidirectional,left,right,east,west,milestone,checkpoint	
siren	medical notifications	police,ambulance,emergency,security,alert,alarm,light	
siren-off	medical notifications	police,ambulance,emergency,security,alert,alarm,light,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute,silent,silence	
sixteenth-notes	multimedia	audio,music,sound,notes,semiquavers	music-4
skip-back	arrows multimedia	arrow,previous,music	
skip-forward	arrows multimedia	arrow,skip,next,music	
skull	gaming	death,danger,bone	
slash	development math	divide,division,or,/	
slice	design	cutter,scalpel,knife	
sliders-horizontal	account	settings,filters,controls	
sliders-vertical	account	settings,controls	sliders
smartphone	devices	phone,cellphone,device,mobile,screen,display,touchscreen,portable,responsive	
smartphone-charging	devices	phone,cellphone,device,mobile,screen,display,touchscreen,portable,responsive,power	
smartphone-nfc	connectivity devices finance	phone,cellphone,device,mobile,screen,display,touchscreen,portable,responsive,contactless,payment,near-field communication	
smartphone-user-round	account devices people	phone,cellphone,device,mobile,screen,display,touchscreen,portable,responsive,user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,avatar,owner,authentication	
snail	animals food-beverage	animal,insect,slow,speed,delicacy,spiral	
snowflake	weather	cold,weather,freeze,snow,winter	
soap-dispenser-droplet	home travel	wash,bath,water,liquid,fluid,wet,moisture,damp,bead,globule	
sofa	home	armchair,furniture,leisure,lounge,loveseat,couch	
solar-panel	home science sustainability	solar panel,solar,panel,sun,energy,electricity,light	
soup	food-beverage	food,dish,restaurant,course,meal,bowl,starter	
space	text	text,selection,letters,characters,font,typography	
spade	gaming shapes	shape,suit,playing,cards	
sparkle	ai shapes	sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,effect,filter,night,celebration	
sparkles	ai gaming multimedia	sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,effect,filter,night	stars
speaker	devices multimedia	sound,audio,music,tweeter,subwoofer,bass,production,producer,dj	
speech	accessibility communication	disability,disabled,dda,human,accessibility,people,sound	
spell-check	development text	alphabet,character,text,font,typography,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,spelling,error,mistake,oversight,typo,correction,code,linter,a	
spell-check-2	development text	alphabet,character,text,font,typography,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,spelling,error,mistake,oversight,typo,correction,code,linter,a	
spline	design	stroke,path,segment,vector,graphics,design,shape,curve,pen,tool,draw	
spline-pointer	cursors design	stroke,path,segment,vector,graphics,design,shape,curve,pen,tool,draw,node,click,pointer,target	
split	arrows development	break,disband,divide,separate,branch,disunite	
spool	tools	bobbin,spindle,yarn,thread,string,sewing,needlework	
sport-shoe	sports	footwear,sports,running,athletic,shoe,sneaker,training,exercise,fitness	
spotlight	devices multimedia photography	winner,soapbox,stage,entertainment,drama,podium,actor,actress,singer,light,beam,play,theatre,show,focus,concert,performance,lens,leaderboard,follow spot,best,highlight	
spray-can	design tools	paint,color,graffiti,decoration,aerosol,deodorant,shaving foam,air freshener	
sprout	nature sustainability	eco,green,growth,leaf,nature,plant,seed,spring,sustainability	
square	multimedia shapes	stop,playback,music,audio,video,rectangle,aspect ratio,1:1,shape	
square-activity	medical multimedia science social	pulse,action,motion,movement,exercise,fitness,healthcare,heart rate monitor,vital signs,vitals,emergency room,er,intensive care,hospital,defibrillator,earthquake,seismic,magnitude,richter scale,aftershock,tremor,shockwave,audio,waveform,synthesizer,synthesiser,music	activity-square
square-arrow-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,backwards,reverse,sign,keyboard,button	arrow-down-square
square-arrow-down-enter	arrows files	direction,movement,vertical,downward,downwards,south,descend,page down,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,download,press,cell,split	
square-arrow-down-exit	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,out,outside,outwards,output,outgoing,export,leave,egress,exit,pane,grid,resize,window,merge,resizing,pour,empty,cell,expand,unfold	
square-arrow-down-left	arrows	direction,movement,diagonal,southwest,south-west,south west,sign,keyboard,button,turn	arrow-down-left-square
square-arrow-down-left-enter	arrows	direction,movement,diagonal,southwest,south-west,south west,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,collapse,fold,exit,close,return,dock	
square-arrow-down-left-exit	arrows	direction,movement,diagonal,southwest,south-west,south west,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-down-left-from-square square-arrow-out-down-left
square-arrow-down-right	arrows	direction,movement,diagonal,southeast,south-east,south east,sign,keyboard,button,turn	arrow-down-right-square
square-arrow-down-right-enter	arrows	direction,movement,diagonal,southeast,south-east,south east,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing	
square-arrow-down-right-exit	arrows	direction,movement,diagonal,southeast,south-east,south east,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-down-right-from-square square-arrow-out-down-right
square-arrow-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,sign,keyboard,button,<-	arrow-left-square
square-arrow-left-enter	arrows	direction,movement,horizontal,leftward,leftwards,west,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,reverse,back,<-,cell,expand,unfold,collapse,fold,split	
square-arrow-left-exit	arrows	direction,movement,horizontal,leftward,leftwards,west,out,outside,outwards,output,outgoing,export,leave,egress,exit,pane,grid,resize,window,merge,resizing,back,reverse,<-,collapse,fold	
square-arrow-right	arrows	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,west,sign,keyboard,button,->	arrow-right-square
square-arrow-right-enter	account arrows development	direction,movement,horizontal,rightward,rightwards,east,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,left,source,place,->,sign in,log in,login,join,auth,data flow,node editor,panel,expand,unfold	
square-arrow-right-exit	account arrows development	direction,movement,horizontal,rightward,rightwards,east,out,outside,outwards,output,outgoing,export,leave,egress,exit,pane,grid,resize,window,merge,resizing,->,sign out,log out,logout,auth,data flow,node editor,expand,unfold,panel,cell,outbound	
square-arrow-up	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,forward,sign,keyboard,button	arrow-up-square
square-arrow-up-enter	arrows	direction,movement,vertical,upward,upwards,north,ascend,page up,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,project,cast,screen,projection,presentation,expand,unfold,cell	
square-arrow-up-exit	arrows files social	direction,movement,vertical,upward,upwards,north,ascend,page up,out,outside,outwards,output,outgoing,export,leave,egress,exit,upload,share,external link,pop out,open in new window	
square-arrow-up-left	arrows	direction,movement,diagonal,northwest,north-west,north west,sign,keyboard,button	arrow-up-left-square
square-arrow-up-left-enter	arrows	direction,movement,diagonal,northwest,north-west,north west,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,merging	
square-arrow-up-left-exit	arrows	direction,movement,diagonal,northwest,north-west,north west,out,outside,outwards,output,outgoing,export,leave,egress,exit	arrow-up-left-from-square square-arrow-out-up-left
square-arrow-up-right	arrows social	direction,movement,diagonal,northeast,north-east,north east,sign,keyboard,button,share	arrow-up-right-square
square-arrow-up-right-enter	arrows	direction,movement,diagonal,northeast,north-east,north east,in,inside,inwards,input,incoming,import,insert,entry,entrance,ingress,pane,grid,resize,window,merge,resizing,expand,unfold,collapse,fold,contract	
square-arrow-up-right-exit	arrows social	direction,movement,diagonal,northeast,north-east,north east,out,outside,outwards,output,outgoing,export,leave,egress,exit,share,open,external,link,redirect	arrow-up-right-from-square square-arrow-out-up-right
square-asterisk	development math security text	password,secret,access,key,multiply,multiplication,glob pattern,wildcard,*,required,mandatory	asterisk-square
square-axis-dashed-horizontal	design photography	dashed,dotted,broken line,reflect,flip,mirror,alignment,centerline	flip-vertical square-centerline-dashed-vertical
square-axis-dashed-vertical	design photography	dashed,dotted,broken line,reflect,flip,mirror,alignment,centerline	flip-horizontal square-centerline-dashed-horizontal
square-axis-horizontal	design layout photography	reflect,flip,mirror,alignment,centerline,split,divide	square-split-vertical split-square-vertical
square-axis-vertical	design layout photography	reflect,flip,mirror,alignment,centerline,split,divide	square-split-horizontal split-square-horizontal
square-bookmark	multimedia photography	photo,book	album
square-bottom-dashed-scissors	design development files text tools	dashed,dotted,broken line,cut,snippet,chop,stationery,crafts	scissors-square-dashed-bottom
square-chart-gantt	charts development time	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,timeline,planning,projects,manage,overview,roadmap,plan,deadline,date,event,range,period,productivity,work,agile,intentions,code,coding,toolbar,button	gantt-chart-square square-gantt-chart
square-check	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	check-square-2
square-check-big	notifications	checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	check-square
square-chevron-down	arrows	direction,movement,vertical,downward,downwards,south,descend,page down,navigation,following,forward,forwards,subsequent,next page,back,menu,panel	chevron-down-square
square-chevron-left	arrows	direction,movement,horizontal,leftward,leftwards,west,navigation,preceding,back,backward,backwards,prior,previous page,previous,less than,fewer,menu,panel,button,keyboard,<	chevron-left-square
square-chevron-right	arrows development	direction,movement,horizontal,rightward,rightwards,east,navigation,following,forward,forwards,subsequent,next page,next,more than,greater,menu,panel,code,coding,command line,terminal,prompt,shell,console,>	chevron-right-square
square-chevron-up	arrows math	direction,movement,vertical,upward,upwards,north,ascend,page up,navigation,preceding,back,backward,backwards,prior,previous page,caret,keyboard,button,mac,control,ctrl,superscript,exponential,power,ahead,menu,panel,^	chevron-up-square
square-chevrons-down	arrows multimedia navigation	bottom,descend,page,page down,scroll,jump,south,caret,button,keyboard,skip,end,last page,latest,feed,chat,pagination,fast,media,menu,panel,double-arrow,outlined,border,seek,rewind,controls,fast-forward	
square-chevrons-left	arrows multimedia navigation	previous,back,rewind,backward,first,beginning,start,west,music,caret,button,keyboard,menu,panel,pagination,skip,skip-back,seek-back,media-controls,player,playlist,track,chapter,jump,timeline,controls,seek,media	
square-chevrons-right	arrows multimedia navigation	next,forward,skip,fast forward,last,end,east,music,caret,button,keyboard,menu,panel,pagination,jump,seek,seek forward,player control,chapter,track,timeline,navigation control,double arrow,media controls,toolbar,keyboard shortcut,skip-to-end,end-of-list	
square-chevrons-up	arrows layout multimedia navigation	top,ascend,page,page up,back to top,scroll,jump,north,caret,button,keyboard,skip,pagination,first page,fast,fast scroll,rewind,jump to start,floating action button,anchor,mac,control,ctrl,menu,panel,timeline,start,first,return,double arrow,seek,playlist,floating action	
square-code	development text	coding,programming,development,developer,dev,gist,source,html,xml	code-square
square-dashed	cursors design	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest	box-select
square-dashed-bottom	development files	dashed,dotted,broken line,rectangle,aspect ratio,1:1,shape,snippet,code,coding	
square-dashed-bottom-code	development files	dashed,dotted,broken line,rectangle,aspect ratio,1:1,shape,snippet,code,coding,programming,development,developer,dev	
square-dashed-kanban	charts development	dashed,dotted,broken line,projects,manage,overview,board,tickets,issues,roadmap,plan,intentions,productivity,work,agile,draft,template,boilerplate,code,coding	kanban-square-dashed
square-dashed-mouse-pointer	cursors development	dashed,dotted,broken line,inspector,element,mouse,click,pointer,box,browser,selector,target,dom,node	mouse-pointer-square-dashed
square-dashed-plus	design layout	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest,plus,add,new,create,+,increase,increment,extra,insert,addition,added,select,placeholder,frame,empty	
square-dashed-search	cursors design	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
square-dashed-text	cursors text	dashed,dotted,broken line,text,typography,typesetting,formatting,writing,lines,paragraph,find,search,selection	text-selection text-select
square-dashed-top-solid	design development layout	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest,border,width,layout,style,design,rectangle,aspect ratio,1:1	
square-dashed-x	design development layout	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,deselect,unselect,select,border,width,layout,style,design,rectangle,aspect ratio,1:1	
square-dashed-x-corner	design development layout	dashed,dotted,broken line,selection,square,rectangular,marquee,tool,box,region,area,region of interest,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,deselect,unselect,select,border,width,layout,style,design,rectangle,aspect ratio,1:1	
square-dimensions	design layout	ratio,size,width,height,resize,scale,frame,proportions,aspect,bounds,measurements,canvas	
square-divide	math	calculate,math,÷,/	divide-square
square-dot	development	git,diff,modified,.	dot-square
square-equal	math	calculate,=	equal-square
square-exclamation-point	notifications	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,rectangle,square,notification,attention,important	
square-function	development letters-digits math	alphabet,character,text,font,typography,programming,code,automation,math	function-square
square-kanban	charts development	projects,manage,overview,board,tickets,issues,roadmap,plan,intentions,productivity,work,agile,code,coding,toolbar,button	kanban-square
square-kanban-plus	charts design development layout	board,project,add,create,plus,agile,tickets,issues,productivity,columns,workflow,planning,dashboard,workspace,collaboration,cards	
square-letter-a	letters-digits	alphabet,character,text,font,typography,uppercase,grade,rating,accessibility,blood type,audio,ampere,electricity,appearance	
square-letter-b	letters-digits	strong,emphasis,format,alphabet,character,text,font,typography,uppercase,bold,blood type,byte,computing,b-side,bus,transit	
square-letter-c	letters-digits	alphabet,character,text,font,typography,uppercase,celsius,temperature,carbon,chemistry,grade,rating	
square-letter-d	letters-digits	alphabet,character,text,font,typography,uppercase,drive,gear,diameter,measurement,vitamin,grade,rating	
square-letter-e	letters-digits	alphabet,character,text,font,typography,uppercase,explicit,content rating,east,empty,energy,grade,rating	
square-letter-f	letters-digits	alphabet,character,text,font,typography,uppercase,fahrenheit,temperature,female,fail,grade,rating,force,aperture,f-stop,camera	
square-letter-g	letters-digits	alphabet,character,text,font,typography,uppercase,gravity,g-force,gram,measurement	
square-letter-h	letters-digits	h1,html,markup,markdown,alphabet,character,text,font,typography,uppercase,heading,hospital,hydrogen,chemistry,hour,time,height,measurement	
square-letter-i	letters-digits	alphabet,character,text,font,typography,uppercase,information,help,input,current,electricity	
square-letter-j	letters-digits	alphabet,character,text,font,typography,uppercase,joule,energy,java,javascript,code	
square-letter-k	letters-digits	alphabet,character,text,font,typography,uppercase,thousand,kilo,kelvin,temperature,potassium,chemistry	
square-letter-l	letters-digits	alphabet,character,text,font,typography,uppercase,learner,driver,litre,left,length,measurement	
square-letter-m	letters-digits navigation transportation	metro,subway,underground,track,line,alphabet,character,text,font,typography,uppercase,million,mega,metre,measurement,male,medium,size	m-square square-m
square-letter-n	letters-digits	alphabet,character,text,font,typography,uppercase,north,neutral,gear,new,nitrogen,chemistry,newton,force,sample size,statistics	
square-letter-o	letters-digits	alphabet,character,text,font,typography,uppercase,oxygen,chemistry,blood type,off,zero,marker	
square-letter-p	letters-digits navigation transportation	parking lot,car park,alphabet,character,text,font,typography,uppercase,parking,phosphorus,chemistry,p-value,statistics,piano,soft,music,page,probability,math	parking-square square-parking
square-letter-p-off	letters-digits navigation transportation	parking lot,car park,alphabet,character,text,font,typography,uppercase,parking,phosphorus,chemistry,p-value,statistics,piano,soft,music,page,probability,math,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,no parking	parking-square-off square-parking-off
square-letter-q	letters-digits	alphabet,character,text,font,typography,uppercase,question,help,queue,charge,electricity,quality,rating	
square-letter-r	letters-digits	alphabet,character,text,font,typography,uppercase,registered trademark,trademark,right,reverse,gear,resistance,electricity,radius,geometry,rating,review	
square-letter-s	letters-digits	alphabet,character,text,font,typography,uppercase,south,small,size,second,time,sulfur,chemistry,save,siemens,electricity	
square-letter-t	letters-digits	alphabet,character,text,font,typography,uppercase,tesla,magnetism,temperature,tonne,measurement,time	
square-letter-u	letters-digits	alphabet,character,text,font,typography,uppercase,rack unit,server,equipment,uranium,chemistry	
square-letter-v	letters-digits	alphabet,character,text,font,typography,uppercase,voltage,volt,electricity,volume,victory,success,vegan,vegetarian,video	
square-letter-w	letters-digits	alphabet,character,text,font,typography,uppercase,watt,power,west,width,measurement,tungsten,chemistry,win	
square-letter-x	letters-digits	alphabet,character,text,font,typography,uppercase,close,dismiss,multiply,math,unknown,variable,x-axis,axis,intersection,cross,chromosome	
square-letter-y	letters-digits	alphabet,character,text,font,typography,uppercase,y-axis,axis,yes,confirm,year,time,chromosome	
square-letter-z	letters-digits	alphabet,character,text,font,typography,uppercase,z-axis,axis,sleep,rest,impedance,electricity,atomic number,chemistry	
square-library	education multimedia text	books,reading,written,authors,stories,fiction,novels,information,knowledge,education,high school,university,college,academy,learning,study,research,collection,vinyl,records,albums,music,package	library-square
square-list	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,options,bullets,unordered,items,menu,navigation,view,toolbar,button	
square-menu	layout	bars,navigation,hamburger,options,menu bar,panel	menu-square
square-minus	development math text	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,decrease,calculator,button,keyboard,line,divider,separator,horizontal rule,hr,html,markup,markdown,---,toolbar,operator,code,coding,minimum,downgrade	minus-square
square-mouse-pointer	cursors development	inspector,element,mouse,click,pointer,box,browser,selector,target,dom,node	inspect
square-off	design shapes	off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,not,none,stopped,checkbox,unchecked,toggle,negation,form,ui	
square-padding	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui	
square-padding-bottom	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis	
square-padding-horizontal	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,right,right edge,rightmost,right side	
square-padding-left	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,indent	
square-padding-right	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis	
square-padding-top	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis	
square-padding-vertical	design layout	padding,design,style,margin,spacing,gap,inner spacing,box model,whitespace,space,offset,alignment,position,layout,css,ui,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,bottom,bottommost,bottom edge,lower edge,lower,below	
square-pause	multimedia	suspend,hold,halt,wait,freeze,stop,break,interruption,music,audio	
square-pen	text	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,biro,ink,marker,felt tip,stationery,artist	pen-box edit pen-square
square-percent	finance math shopping social	discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,verified,unverified,sticker	percent-square
square-pi	development letters-digits math	alphabet,character,text,font,typography,constant,code,coding,programming,symbol,trigonometry,geometry,formula	pi-square
square-pilcrow	text	paragraph,mark,paraph,blind,typography,type,text,prose,symbol	pilcrow-square
square-play	multimedia	start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,music,audio,video	play-square
square-plus	development math text	plus,add,new,create,+,increase,increment,extra,insert,addition,added,positive,calculate,calculator,button,keyboard,toolbar,maximum,upgrade,operator,join,concatenate,code,coding	plus-square
square-plus-corner	development math text	plus,add,new,create,+,increase,increment,extra,insert,addition,added,positive,calculate,calculator,button,keyboard,toolbar,maximum,upgrade,operator,join,concatenate,code,coding	
square-power	devices	on,off,device,switch,toggle,binary,boolean,reboot,restart,button,keyboard,troubleshoot	power-square
square-radical	development math	calculate,formula,math,operator,root,square,symbol	
square-round-corner	design development layout	border,radius,style,design,corner,layout,round,rounded	
square-scissors	design development files text tools	cut,snippet,chop,stationery,crafts,toolbar,button	scissors-square
square-sigma	letters-digits math text	alphabet,character,text,font,typography,sum,calculate,formula,math,enumeration,enumerate	sigma-square
square-slash	development math	git,diff,ignored,divide,division,shortcut,or,/	slash-square
square-sparkles	ai multimedia photography	sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,picture,photo	
square-square	layout	float,center,centre,middle,rectangle	
square-stack	development files text	versions,clone,copy,duplicate,multiple,revisions,version control,backup,history	
square-star	gaming sports	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,badge,medal,honour,decoration,order,pin,laurel,trophy,medallion,insignia,bronze,silver,gold	
square-stop	multimedia	halt,end,terminate,finish,cancel,abort,discontinue,interrupt,break,cease,media,music	
square-terminal	development	coding,programming,development,developer,dev,code,command line,prompt,shell	terminal-square
square-text	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,content,note,document,body,copy,article,square,container,block,card,placeholder,log,page,paper,sheet,list,script,code,editor	
square-text-align-bottom-center	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,center,centre,middle,alignment,text box,table cell	
square-text-align-bottom-left	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-text-align-bottom-right	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,bottom,bottommost,bottom edge,lower edge,lower,below,vertical,block,y,y-axis,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-text-align-middle-center	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,center,centre,middle,alignment,text box,table cell	
square-text-align-middle-left	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,center,centre,middle,position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-text-align-middle-right	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,center,centre,middle,position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-text-align-top-center	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,center,centre,middle,alignment,text box,table cell	
square-text-align-top-left	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-text-align-top-right	layout text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,top,topmost,top edge,upper edge,upper,above,vertical,block,y,y-axis,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,alignment,text box,table cell	
square-user	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	user-square
square-user-round	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	user-square-2
square-x	math notifications	x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,math,multiply,multiplication	x-square
squares-exclude	design	square,pathfinder,path,exclude,invert,xor,shape,vector	
squares-intersect	design	square,pathfinder,path,intersect,shape,include,vector	
squares-subtract	design	square,pathfinder,path,minus,subtract,subtraction,shape,front,vector	
squares-unite	design	square,pathfinder,path,unite,union,shape,merge,vector	
squircle	shapes	shape	
squircle-dashed	design development shapes	shape,dashed,dotted,broken line,pending,progress,issue,draft,code,coding,version control	
squirrel	animals	animal,rodent,pet,pest,nuts,retrieve,updates,storage,stash	
stairs-arrow-down-left	arrows buildings navigation	steps,stairwell,staircase,descending,downstairs,floor,level,wayfinding,signage,direction,diagonal,descent,egress,emergency exit,route	
stairs-arrow-up-right	arrows buildings navigation	steps,stairwell,staircase,ascending,upstairs,floor,level,wayfinding,signage,direction,diagonal,access,transition,route,vertical	
stamp	design tools	mark,print,clone,loyalty,library	
star	emoji gaming shapes social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like	
star-check	emoji gaming shapes social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled	
star-half	social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like	
star-minus	emoji gaming shapes social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,deselect	
star-off	social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,dislike,unlike,remove,unrate	
star-plus	emoji gaming shapes social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,plus,add,new,create,+,increase,increment,extra,insert,addition,added,join	
star-x	emoji gaming shapes social	starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,mark,symbol,shape,vector,design,graphic	
steering-wheel	gaming sports transportation	driving,driver,steering,wheel,helm,racing,racer,motor sport,formula one,formula 1,f1,car,vehicle,direction,cockpit,automotive	
step-back	arrows multimedia	arrow,previous,music,left,reverse	
step-forward	arrows multimedia	arrow,next,music,right,continue	
stethoscope	medical science	phonendoscope,medical,heart,lungs,sound,patient	
sticker	emoji social	reaction,emotion,smile,happy,feedback	
sticky-note	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office	
sticky-note-check	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,selected,okay,ok,enabled	
sticky-note-minus	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-	
sticky-note-off	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,mute	
sticky-note-plus	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
sticky-note-x	social text	post-it,comment,annotation,reaction,memo,reminder,todo,task,idea,brainstorm,document,page,paper,sheet,stationary,office,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
sticky-notes	social text	post-it,annotation,memo,reminder,todo,tasks,ideas,brainstorm,documents,notes,multiple,collection,group,stack,clone,duplicate,copy	
stone	nature	mineral,geology,nature,solid,pebble,crystal,ore,hard,coal,stone,rock,boulder	
store	buildings navigation shopping	shop,supermarket,stand,boutique,building,sell,selling,merchant	
stretch-horizontal	layout	items,flex,justify,distribute	
stretch-vertical	layout	items,flex,justify,distribute	
strikethrough	text	alphabet,character,text,font,typography,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,cross out,format	
stroke-line-cap-butt	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,endpoint,flat,flush	
stroke-line-cap-round	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,endpoint,arc,circular,smooth	
stroke-line-cap-square	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,endpoint,projecting,extended,flat	
stroke-line-join-bevel	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,edge,intersection,angle,chamfer,trim,flat,diagonal	
stroke-line-join-miter	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,edge,intersection,angle,sharp,rect	
stroke-line-join-round	design shapes	stroke,path,segment,vector,graphics,design,shape,curve,edge,intersection,angle,arc,circular,smooth	
stroke-width	design	stroke,path,segment,vector,graphics,design,shape,curve,line,thickness,weight,outline,brush size,pen size,drawing,editor,vector graphics	
subscript	text	alphabet,character,text,font,typography,digit,number,numeral,numeric,numerical	
summary	ai text	brief,abstract,synopsis,report,digest,outline,recap,condensation,summary,ai,text,typography,typesetting,formatting,writing,lines,paragraph,overview	
sun	accessibility sustainability weather	brightness,weather,light,summer	
sun-dim	accessibility weather	brightness,dim,low,brightness low	
sun-medium	accessibility weather	brightness,medium	
sun-moon	accessibility	brightness,weather,light,summer,dark,moon,sun,theme,auto theme,system theme,appearance	
sun-snow	weather	weather,air conditioning,temperature,hot,cold,seasons	
sunrise	time weather	weather,time,morning,day	
sunset	time weather	weather,time,evening,night	
superscript	text	alphabet,character,text,font,typography,digit,number,numeral,numeric,numerical,exponent	
swatch-book	design photography	colors,colours,swatches,pantone,shades,tint,hue,saturation,brightness,theme,scheme,palette,samples,textile,carpet	
switch-camera	communication devices photography	photo,selfie,front,back	
sword	gaming	battle,challenge,combat,duel,fantasy,game,knight,melee,medieval,offense,rpg,sharp,weapon,war,warrior	
swords	gaming	battle,challenge,combat,conflict,crossed,duel,faction,fantasy,game,melee,medieval,opponent,rivalry,rpg,versus,weapon,war,warrior	
syringe	medical science	medicine,medical,needle,pump,plunger,nozzle,blood	
table	files text	spreadsheet,grid,csv,xls,xlsx,excel	
table-2	files text	spreadsheet,grid,csv,xls,xlsx,excel	
table-cells-merge	files text	spreadsheet,grid,csv,xls,xlsx,excel,row	
table-cells-split	files text	spreadsheet,grid,csv,xls,xlsx,excel,row	
table-columns-split	files text	spreadsheet,grid,csv,xls,xlsx,excel,cut,break,divide,separate,segment	
table-dictionary	development files text	spreadsheet,grid,csv,xls,xlsx,excel,lookup,key-value,vocabulary,taxonomy,glossary,lexicon,mapping	
table-of-contents	text	text,typography,typesetting,formatting,writing,lines,paragraph,toc,outline,navigation,document structure,index,overview,sections,chapters,content,documentation,manual,knowledge base,faq	
table-properties	development files text	spreadsheet,grid,csv,xls,xlsx,excel,property list,plist,dictionary,object,hash	
table-rows-split	files text	spreadsheet,grid,csv,xls,xlsx,excel,cut,break,divide,separate,segment	
table-tennis	gaming sports	ping-pong,bat,paddle,racquet,racket,net,bounce,score	
tablet	devices	device,mobile,screen,display,touchscreen,portable,responsive	
tablet-smartphone	design development devices	device,mobile,screen,display,touchscreen,portable,responsive,phone,cellphone,screens,browser,testing	
tablets	medical	medicine,medication,drug,prescription,pills,pharmacy	
tag	account shopping	label,badge,ticket,mark,sell,selling,promotion,promo	
tag-cog	account shopping	label,badge,ticket,mark,sell,selling,promotion,promo,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,pricing,taxonomy,automation	
tag-plus	account shopping	label,badge,ticket,mark,sell,selling,promotion,promo,plus,add,new,create,+,increase,increment,extra,insert,addition,added	
tag-x	account shopping	label,badge,ticket,mark,sell,selling,promotion,promo,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error	
tags	account shopping	labels,badges,tickets,marks,copy,multiple	
tally-1	gaming math	count,score,enumerate,days,one,1,first,bar,prison,cell,sentence	
tally-2	gaming math	count,score,enumerate,days,two,2,second,double,bars,prison,cell,sentence	
tally-3	gaming math	count,score,enumerate,days,three,3,third,triple,bars,prison,cell,sentence	
tally-4	gaming math	count,score,enumerate,days,4,fourth,quadruple,bars,prison,cell,sentence	
tally-5	gaming math	count,score,enumerate,days,five,5,fifth,bars,prison,cell,sentence,slash,/	
tangent	design math shapes	tangential,shape,circle,geometry,trigonometry,bezier curve	
target	gaming	logo,bullseye,deadline,projects,overview,work,productivity,result,outcome,objective,okr	
telescope	science tools	astronomy,space,discovery,exploration,explore,vision,perspective,focus,stargazing,observe,view	
tennis-ball	gaming sports	court,racquet,racket,net,deuce,love,bounce	
tent	nature travel	tipi,teepee,wigwam,lodge,camping,campsite,holiday,retreat,nomadic,native american,indian,wilderness,outdoors	
tent-tree	nature travel	tipi,teepee,wigwam,lodge,camping,campsite,holiday,retreat,nomadic,native american,indian,wilderness,outdoors	
terminal	development	coding,programming,development,developer,dev,code,command line,prompt,shell	
test-tube	science	tube,vial,phial,flask,ampoule,ampule,lab,chemistry,experiment,test	
test-tube-diagonal	science	tube,vial,phial,flask,ampoule,ampule,lab,chemistry,experiment,test	test-tube-2
test-tubes	science	tubes,vials,phials,flasks,ampoules,ampules,lab,chemistry,experiment,test	
text-align-center	text	text,typography,typesetting,formatting,writing,lines,paragraph,alignment,center,centre,middle	align-center
text-align-end	text	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,text,typography,typesetting,formatting,writing,lines,paragraph,alignment	align-right
text-align-justify	text	text,typography,typesetting,formatting,writing,lines,paragraph,alignment,justified,menu,list	align-justify
text-align-justify-center	text	text,typography,typesetting,formatting,writing,lines,paragraph,alignment,justified,center,centre,middle,editor,document	
text-align-justify-end	text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,alignment,justified,end,editor,document	
text-align-justify-start	text	text,typography,typesetting,formatting,writing,lines,paragraph,position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,alignment,justified,start,editor,document	
text-align-start	text	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,text,typography,typesetting,formatting,writing,lines,paragraph,alignment,list	text align-left
text-cursor	cursors text	select,caret,type,typing,write,writing,edit,insert,input,textarea	
text-cursor-input	layout text	select	
text-initial	text	alphabet,character,text,font,typography,typesetting,formatting,writing,lines,paragraph,drop cap,format,letter,font size	letter-text
text-pen	development text	edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize,text,typography,typesetting,formatting,lines,paragraph,quick,autosave,prompt,scratch,authoring	
text-quote	text	text,typography,typesetting,formatting,writing,lines,paragraph,blockquote,quotation,indent,reply,response	
text-search	text	search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe,data,copy,txt,pdf,document	
text-wrap	text	text,typography,typesetting,formatting,writing,lines,paragraph,words,break	wrap-text
theater	buildings social	theater,theatre,entertainment,podium,stage,musical	
thermometer	weather	temperature,celsius,fahrenheit,weather	
thermometer-snowflake	weather	temperature,celsius,fahrenheit,weather,cold,freeze,freezing	
thermometer-sun	weather	temperature,celsius,fahrenheit,weather,warm,hot	
thumbs-down	emoji social	dislike,bad,emotion	
thumbs-up	emoji social	like,good,emotion,recommend,recommendation	
tic-tac-toe	gaming	alphabet,character,text,font,typography,game,board,grid,strategy,noughts and crosses	
ticket	account transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation	
ticket-check	transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,booked,purchased,receipt,redeemed,certified,checked,used	
ticket-minus	transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unbook,decrease	
ticket-percent	shopping transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,discount,sale,offer,deal,markdown,savings,reduction,rate,interest,tax,ratio,fraction,proportion,percentage,%,marketing,reduced,price tag,book,purchase	
ticket-plus	transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,plus,add,new,create,+,increase,increment,extra,insert,addition,added,book,purchase	
ticket-slash	transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,off,disable,hide,restricted,turn off,block,/,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,redeemed,used,marked,checked,verified,spoiled,invalidated,void,denied,refused,banned,barred,cancellation,refunded,error	
ticket-x	transportation	entry,pass,voucher,event,concert,show,perforated,dashed,invite,invitation,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,refunded,used,void,invalidated,spoiled,denied,refused,banned,barred,forbidden,prohibited	
tickets	transportation travel	trip,travel,pass,entry,voucher,event,concert,show,perforated,dashed	
tickets-plane	transportation travel	plane,trip,airplane,flight,travel,fly,takeoff,vacation,passenger,pass,check-in,airport	
timeline	time	tags,history	
timer	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,stopwatch	
timer-off	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,stopwatch,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
timer-reset	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,stopwatch	
toggle-left	development layout	position,placement,left,left edge,leftmost,left side,horizontal,inline,x,x-axis,on,off,switch,boolean	
toggle-right	development layout	position,placement,right,right edge,rightmost,right side,horizontal,inline,x,x-axis,on,off,switch,boolean	
toilet	home travel	toilet,potty,bathroom,washroom	
tombstone	development gaming navigation	grave,gravestone,headstone,cemetery,graveyard,death,memorial,funeral,halloween,rip,obituary,deceased,epitaph,mourning,bereavement,condolence,deprecated,retired,archived,decommissioned	
tool-case	development home tools	tools,maintenance,repair	
toolbox	home tools	toolkit,tools,trunk,chest,box,storage,utility,utilities,container,kit,set,repair,fix,service,maintenance,mechanic,workshop,construction,hardware,equipment,gear,handyman,engineering,craft,diy	
toothbrush	home medical travel	dental care,oral hygiene,brushing,teeth,dentist,bathroom,toiletries,personal care,cleaning,bristles,handle,plaque,toothpaste,self care,grooming	
toothbrush-sparkles	home medical travel	dental care,oral hygiene,brushing,teeth,dentist,bathroom,toiletries,personal care,cleaning,bristles,handle,plaque,toothpaste,self care,grooming,sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,fresh,clean	
tornado	weather	weather,wind,storm,hurricane	
torus	design food-beverage math shapes	donut,doughnut,ring,hollow,3d,fast food,junk food,snack,treat,sweet,sugar,dessert	
touchpad	devices	trackpad,cursor	
touchpad-off	devices	trackpad,cursor,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
towel-rack	home travel	flannel,bathroom,toiletries,sanitation,clean,fresh,dry,laundry,laundrette,hospitality,housekeeping,room service,spa break,health club,amenities,hanging	
tower-control	buildings transportation travel	airport,travel,tower,transportation,lighthouse	
toy-brick	development gaming	lego,block,addon,plugin,integration	
tractor	food-beverage sustainability transportation	farming,farmer,ranch,harvest,equipment,vehicle	
traffic-cone	transportation	roadworks,tarmac,safety,block	
trailer	logistics transportation	tow,shipping,delivery,haulage,vehicle,equipment,freight	
train-front	transportation	railway,metro,subway,underground,high-speed,bullet,fast,track,line,station,transportation,vehicle,commute,travel,rail,liner,passenger	
train-front-tunnel	navigation transportation	railway,metro,subway,underground,high-speed,bullet,fast,track,line,station,transportation,vehicle,commute,travel,rail,liner,passenger,speed	
train-high-speed	transportation travel	railway,metro,subway,underground,high-speed,bullet,fast,track,line,station,transportation,vehicle,commute,travel,rail,liner,passenger	
train-track	navigation transportation	railway,line	
tram-front	transportation	railway,metro,subway,underground,track,line,tourism	train
transgender	medical people	gender,inclusive	
trash	files mail	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,empty,deletion,cleanup,junk,garbage,bin,waste,recycle,discard,rubbish	trash-2
trash-leaf	files mail sustainability	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,empty,deletion,cleanup,junk,garbage,bin,waste,recycle,discard,rubbish,compost,organic,biodegradable,eco,green,environment,sustainability,composting,food waste,garden waste,yard waste	
trash-off	files mail	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,empty,deletion,cleanup,junk,garbage,bin,waste,recycle,discard,rubbish,off,disable,hide,restricted,turn off,block,/,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,trash,prevent,locked,protected	
tree-deciduous	nature sustainability	tree,forest,park,nature	
tree-palm	nature sustainability travel	vacation,leisure,island	palmtree
tree-pine	nature sustainability	tree,pine,forest,park,nature	
trees	nature sustainability	tree,forest,park,nature	
trending-down	arrows charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,direction,movement,vertical,downward,downwards,south,descend,page down	
trending-up	arrows charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,direction,movement,vertical,upward,upwards,north,ascend,page up	
trending-up-down	arrows charts	diagram,graph,visualization,data,analytics,analysis,statistics,presentation,reporting,data visualisation,visualisation,analyze,kpi,metrics,insights,direction,movement,vertical,upward,upwards,north,ascend,page up,downward,downwards,south,descend,page down,arrows,estimated,indeterminate,data fluctuation,uncertain,forecast,variable,prediction,dynamic,volatile	
triangle	shapes	equilateral,delta,shape,pyramid,hierarchy	
triangle-dashed	shapes	equilateral,delta,shape,pyramid,hierarchy,dashed,dotted,broken line	
triangle-exclamation-point	development notifications shapes	alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,linter	triangle-alert
triangle-right	math shapes	direction,movement,horizontal,rightward,rightwards,east,volume,controls,controller,tv remote,geometry,delta,ramp,slope,incline,increase	
trophy	gaming sports	prize,sports,winner,achievement,award,champion,celebration,victory,competition,tournament,leaderboard,ranking,success,reward,cup,first,gold,result	
trowel	tools	masonry,mortar,bricklaying,builder,construction,tool,hand tool,bricklayer,brick,cement,plaster,plastering,pointing,concrete	
truck	logistics transportation	delivery,van,shipping,haulage,lorry	
truck-electric	logistics transportation	delivery,van,shipping,haulage,lorry,electric	
tube-lotion	home medical shopping travel	sunscreen,sunblock,spf,uv,cream,skincare,toothpaste,ointment,bottle,toiletries,bathroom,beach,summer	
turkish-lira	finance	currency,money,cash,banknote,funds,finance,payment,balance,transaction,bill,invoice,receipt,fee,subscription,price,cost,amount,revenue,income,expense,banking,exchange,financial,economy,pricing,prices,monetization	
turntable	home multimedia	record player,gramophone,stereo,phonograph,vinyl,lp,disc,platter,cut,music,analog,retro,dj deck,disc jockey,scratch,spinning	
turtle	animals	animal,pet,tortoise,slow,speed	
tv	communication devices multimedia	television,stream,display,widescreen,high-definition,hd,1080p,4k,8k,smart,digital,video,entertainment,showtime,channels,terrestrial,satellite,cable,broadcast,live,frequency,tune,scan,aerial,receiver,transmission,signal,connection,connectivity	
tv-minimal	devices multimedia	television,stream,display,widescreen,high-definition,hd,1080p,4k,8k,smart,digital,video,entertainment,showtime,channels,terrestrial,satellite,cable,broadcast,live,frequency,tune,scan,aerial,receiver,transmission,signal,connection,connectivity,flat screen,home cinema,catchup	tv-2
tv-minimal-play	devices multimedia	television,stream,display,widescreen,high-definition,hd,1080p,4k,8k,smart,digital,video,entertainment,showtime,channels,terrestrial,satellite,cable,broadcast,live,frequency,tune,scan,aerial,receiver,transmission,signal,connection,connectivity,flat screen,home cinema,catchup,start,run,running,execute,launch,resume,preview,begin,continue,proceed,activate,trigger,initiate,movie,ott,film	
type	letters-digits text	alphabet,character,text,font,typography	
type-outline	letters-digits text	alphabet,character,text,font,typography,silhouette,profile,contour,stroke,line	
umbrella	weather	rain,weather,insurance,coverage	
umbrella-off	weather	rain,weather,insurance,coverage,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,uncovered,uninsured,antivirus,unprotected,risky	
underline	text	alphabet,character,text,font,typography,format	
undo	arrows text	redo,rerun,history	
undo-2	arrows text	redo,rerun,history,back,return,reverse,revert,direction,u-turn	
undo-dot	arrows text	redo,rerun,history,step,back	
ungroup	files layout	cubes,packages,parts,units,collection,cluster,separate	
university	buildings education navigation	building,education,childhood,school,college,academy,institute	school-2
unplug	connectivity development devices	electricity,energy,electronics,socket,outlet,disconnect	
upload	arrows files	file	
usb	connectivity devices	universal,serial,bus,controller,connector,interface	
usb-c-port	connectivity devices	universal,serial,bus,controller,connector,interface,socket,plug,slot,data,input,output	
user	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	
user-check	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,followed,subscribed	
user-clock	account people time	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,log,recent,activity,session,avatar,badge,reminder,audit	
user-cog	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools	
user-exclamation-point	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,flagged,suspicious,reported,violation,moderation,account issue,review	
user-group	account people social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group,team,community,membership,collaboration,organization,directory,staff,family,ancestry,ancestors,lineage,parents	
user-key	account security	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,login,roles,permissions	
user-lock	account security	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked	
user-minus	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unfollow,unsubscribe	
user-pen	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	
user-plus	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,plus,add,new,create,+,increase,increment,extra,insert,addition,added,follow,subscribe,invite,invitation	
user-question-mark	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,anonymous,unverified,verification	
user-round	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username	user-2
user-round-arrow-left	account people	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,direction,movement,horizontal,leftward,leftwards,west,assign,move,give,setup,self,me,myself,avatar,incoming,recipient,assignee,inbound	
user-round-check	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,checkmark,done,completed,finished,successful,confirmed,verified,validated,approved,accepted,correct,valid,ticked,task,todo,selected,okay,ok,enabled,followed,subscribed	user-check-2
user-round-clock	account people time	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history,log,recent,activity,session,avatar,badge,reminder,audit	
user-round-cog	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools	user-cog-2
user-round-exclamation-point	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,alert,warning,danger,caution,notice,error,risk,concern,hazard,exclamation mark,exclamation point,!,critical,urgent,severity,punctuation,symbol,flagged,suspicious,reported,violation,moderation,account issue,review	
user-round-group	account people social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group,team,community,membership,collaboration,organization,directory,staff,family,ancestry,ancestors,lineage,parents	
user-round-key	account security	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,key,password,security,secure,keychain,key ring,access,credentials,unlocked,permission,authentication,authorization,passkey,secret,token,API key,encryption,protection,protected,privacy,private,public,license,ownership,login,roles,permissions	
user-round-minus	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,unfollow,unsubscribe	user-minus-2
user-round-pen	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	
user-round-plus	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,plus,add,new,create,+,increase,increment,extra,insert,addition,added,follow,subscribe,invite,invitation	user-plus-2
user-round-question-mark	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,help,assistance,support,guide,tutorial,manual,faq,hint,query,unknown,unidentified,unspecified,uncertain,unsure,doubt,undetermined,missing,to be determined,mystery,question,question mark,?,quiz,inquiry,enquiry,ask,punctuation,symbol,anonymous,unverified,verification	
user-round-search	account social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
user-round-shield	account security	security,protection,admin,guard,privacy,account,role,permissions,profile,identity,trusted	
user-round-star	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,admin,avatar,moderator,verified,badge,champion	
user-round-stethoscope	account medical	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,doctor,physician,clinician,practitioner,healthcare,medical,medicine,hospital,clinic,stethoscope,health,consultation,examination,diagnosis,care provider,medical staff	
user-round-x	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,unfollow,unsubscribe	user-x-2
user-search	account social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,search,magnifier,scan,scanning,browsing,finding,find,lookup,query,locate,explore,discover,browse,inspect,examine,investigate,magnifying glass,lens,zoom,inspection,visual search,loupe	
user-shield	account people security	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,shield,privacy,safeguard,security,cybersecurity,secure,safety,protection,protected,guard,guardian,defense,defence,defender,prevention,permissions,role	
user-star	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,starred,featured,favorite,favourite,save,wishlist,bookmark,highlight,important,priority,rating,review,score,quality,award,achievement,excellence,like,admin	
user-x	account	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,unfollow,unsubscribe	
users	account people	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group	
users-collaboration	account people social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group,collaboration,team,communication,cooperative,workspace,peer-to-peer,p2p,shared,delegation,handoff,coauthor	
users-round	account people	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group	users-2
users-round-collaboration	account people social	user,people,identity,individual,personal,person,account,contact,profile,member,client,participant,guest,customer,username,group,collaboration,team,communication,cooperative,workspace,peer-to-peer,p2p,shared,delegation,handoff,coauthor	
utensils	food-beverage navigation travel	fork,knife,cutlery,flatware,tableware,silverware,food,restaurant,meal,breakfast,dinner,supper	fork-knife
utensils-crossed	food-beverage navigation travel	fork,knife,cutlery,flatware,tableware,silverware,food,restaurant,meal,breakfast,dinner,supper	fork-knife-crossed
utility-pole	buildings home sustainability	electricity,energy,transmission line,telegraph pole,power lines,phone	
van	logistics transportation	minivan,cart,wagon,truck,lorry,trailer,camper,vehicle,drive,trip,journey,van,transport,carriage,delivery,travel	
variable	development math	alphabet,character,text,font,typography,code,coding,programming,symbol,calculate,algebra,x,parentheses,parenthesis,brackets,parameter,(,)	
vault	finance home security	safe,lockbox,deposit,locker,coffer,strongbox,safety,secure,storage,valuables,bank	
vector-polygon	design math shapes	map,vector,geometry,coordinates,shape,location,boundary,area,region,gis,geospatial,vertices,points,outline,drawing,design,math	
vector-square	design math shapes	shape,geometry,art,width,height,size,calculate,measure,select,graphics,box	
vegan	food-beverage sustainability	alphabet,character,text,font,typography,vegetarian,fruitarian,herbivorous,animal rights,diet	
venetian-mask	account gaming	mask,masquerade,impersonate,secret,incognito	
venus	medical people	gender,sex,female,feminine,woman,girl	
venus-and-mars	medical people	gender,sex,intersex,androgynous,hermaphrodite	
vibrate	devices notifications	smartphone,notification,rumble,haptic feedback,screen	
vibrate-off	devices notifications	smartphone,notification,rumble,haptic feedback,screen,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,notifications	
video	communication devices multimedia photography	camera,movie,film,recording,motion picture,camcorder,reel	
video-off	communication devices multimedia photography	camera,movie,film,recording,motion picture,camcorder,reel,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
videotape	devices files multimedia photography	vhs,movie,film,recording,motion picture,showreel,cassette	
view	design photography	eye,look	
virus	medical science security	pathogen,infection,disease,illness,contagion,outbreak,pandemic,epidemic,covid,coronavirus,germ,microbe,microorganism,biology,medical,healthcare,malware,cybersecurity,threat	
virus-off	medical science security	pathogen,infection,disease,illness,contagion,outbreak,pandemic,epidemic,covid,coronavirus,germ,microbe,microorganism,biology,medical,healthcare,malware,cybersecurity,threat,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,antivirus,removed,clean,safe,prevention,quarantine	
voicemail	communication devices	phone,cassette,tape,reel,recording,audio	
volcano	nature travel weather	eruption,lava,magma,ash,crater,mountain,geology,disaster,hazard,nature	
volleyball	sports travel	beach,sand,net,holiday,vacation,summer,soccer,football,futbol,kick,pitch,goal,score,bounce,leather,wool,yarn,knitting,sewing,thread,embroidery,textile	
volume	communication multimedia	music,sound,mute,speaker	
volume-1	communication multimedia	music,sound,mute,speaker	
volume-2	communication multimedia	music,sound,mute,speaker	
volume-off	communication multimedia	music,sound,mute,speaker,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
volume-x	communication multimedia	music,sound,mute,speaker	
vote	social	vote,poll,ballot,political,social,check,tick	
wallet	account finance	money,finance,pocket,budget	
wallet-cards	account finance	money,finance,pocket,budget,wallet,cards,banking,cash,debit,transport,credit,purchase,payment,shopping,retail,consumer,cc	
wallet-minimal	account finance	money,finance,pocket,budget	wallet-2
wallpaper	devices photography	background,texture,image,art,design,visual,decor,pattern,screen,cover,lock screen	
wand	cursors design gaming photography	sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,wizard,magician,selection	
wand-sparkles	ai cursors design gaming photography	sparkle,magic,ai,stars,glitter,shimmer,twinkle,shine,shiny,enchantment,polish,sanitize,artificial intelligence,smart,assistant,automation,generate,enhancement,wizard,magician,selection	wand-2
wardrobe	home shopping	armoire,bedroom,cabinet,closet,clothes,clothing,apparel,cupboard,dresser,drawer,shelves,furniture,storage	
warehouse	buildings logistics navigation	storage,storehouse,depot,depository,repository,stockroom,logistics,building	
warehouse-waves	buildings development	storage,storehouse,depot,depository,repository,stockroom,logistics,building,lakehouse,lake warehouse,data lake,data warehouse,data platform,analytics,big data,water,lake	
washing-machine	devices home travel	tumble dryer,amenities,electronics,cycle,clothes,rinse,spin,drum	
watch	time	clock,time,hour,minute,second,timestamp,timer,duration,interval,frequency,schedule,deadline,pending,delayed,watch,history	
waves-arrow-down	sustainability weather	direction,movement,vertical,downward,downwards,south,descend,page down,water,sea,level,sound,hertz,wavelength,vibrate,low,tide,ocean,rising,down,falling	
waves-arrow-up	sustainability weather	direction,movement,vertical,upward,upwards,north,ascend,page up,water,sea,level,sound,hertz,wavelength,vibrate,high,tide,ocean,rising	
waves-horizontal	multimedia navigation sustainability weather	water,sea,sound,hertz,wavelength,vibrate,ocean,swimming,frequency	waves
waves-ladder	home sports	swimming,water,pool,lifeguard,ocean,🌊,🏊‍♂️,🏊‍♀️,🏊,🥽	
waves-vertical	weather	steam,warmth,temperature,burn,hot,boiling,heat,smoke,vapor,smell,aroma,sauna	
waypoints	development navigation security	network,nodes,edges,links,connections,relationships,structure,topology,indirection,vpn,virtual private network,proxy,bounce,reroute,path,journey,planner,stops,stations,shared,spread,viral	
webcam	communication devices	camera,security	
webcam-off	communication devices	camera,security,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
webhook	development	push,api,interface,callback	
webhook-off	development	push,api,interface,callback,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
weight	math	mass,heavy,lead,metal,measure,geometry,scales,balance	
weight-tilde	math	measure,scale,estimate,load,balance,size,measurement,quantity,mass	
wheat	food-beverage	corn,cereal,grain,gluten	
wheat-off	food-beverage	corn,cereal,grain,gluten,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,gluten free,allergy,intolerance,diet	
whistle	notifications sports	alert,signal,sound,blow,noise,coach,trainer,referee,gym,game,training,sports,traffic cops,police,lifeguard,safety,rescue,emergency	
whole-word	text	alphabet,character,text,font,typography,selection,letters,characters	
wifi	connectivity devices	connection,signal,wireless,network	
wifi-cog	connectivity devices	connection,signal,wireless,network,cog,cogwheel,gear,pinion,sprocket,settings,configuration,preferences,options,customization,controls,control panel,edit,tools,directory,control	
wifi-high	connectivity devices	connection,signal,wireless,network	
wifi-lock	connectivity devices security	connection,signal,wireless,network,lock,padlock,private,privacy,protection,password,secure,security,safety,protected,restricted,encrypted,authorization,read-only,blocked,locked,admin,hotspot,ssid,guest,router,access,authentication	
wifi-low	connectivity devices	connection,signal,wireless,network	
wifi-off	connectivity devices	connection,signal,wireless,network,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,disconnected	
wifi-pen	connectivity devices	connection,signal,wireless,network,edit,modify,update,revise,amend,create,change,write,writer,writing,pencil,compose,draft,author,annotate,comment,note,draw,sketch,doodle,rename,customize	
wifi-sync	connectivity devices	connection,signal,wireless,network,synchronize,synchronise,refresh,reload,update,reconnect,retry,renew,rerun,repeat,cycle,reset,restart	
wifi-zero	connectivity devices	connection,signal,wireless,network	
wind	sustainability weather	weather,air,blow	
wind-arrow-down	sustainability weather	weather,air,blow,direction,movement,vertical,downward,downwards,south,descend,page down,pressure	
wind-arrow-up	sustainability weather	weather,air,blow,direction,movement,vertical,upward,upwards,north,ascend,page up,pressure,gust,windy,sort,increase	
wine	food-beverage	alcohol,beverage,bar,drink,glass,sommelier,vineyard,winery	
wine-off	food-beverage	alcohol,beverage,bar,drink,glass,sommelier,vineyard,winery,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,alcohol free,abstinence,abstaining,teetotalism,allergy,intolerance	
workflow	development	network,nodes,edges,links,connections,relationships,structure,topology,action,continuous integration,ci,automation,devops,node,connection,ci/cd,cicd,pipeline,deploy	
worm	animals security	invertebrate,grub,larva,snake,crawl,wiggle,slither,pest control,computer virus,malware	
wrench	account development tools	account,settings,spanner,diy,toolbox,build,construction	
wrench-off	account development tools	account,settings,spanner,diy,toolbox,build,construction,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line,service,maintenance	
x	letters-digits math notifications	alphabet,character,text,font,typography,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,math,multiply,multiplication	
x-circle	math notifications	x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,incorrect,wrong,mistake,failure,linter,multiply,multiplication	
x-line-top	letters-digits math notifications	alphabet,character,text,font,typography,x,remove,delete,cancel,clear,close,discard,dismiss,erase,abort,reject,canceled,cancelled,cancellation,cross,times,ex,×,deny,decline,refuse,disabled,failed,unavailable,error,math,multiply,multiplication,line,top,arrow,navigation,up,pointer,direction,vector,symbol,mean,median,average,x̄	
zap	devices photography weather	flash,camera,lightning,electricity,energy,power,quick,thunder,thunderbolt	
zap-off	devices photography	flash,camera,lightning,electricity,energy,power,quick,thunder,thunderbolt,off,disable,hide,restricted,turn off,block,/,cancel,cancelled,disabled,inactive,unavailable,deactivated,slash,blocked,ban,prohibited,forbidden,disallowed,hidden,invisible,strikethrough,crossed out,diagonal line	
zodiac-aquarius	emoji social	water bearer,waves,innovation,air,future,astrology,star sign,horoscope,constellation,celestial	
zodiac-aries	emoji social	ram,horns,fire,energy,initiative,astrology,star sign,horoscope,constellation,celestial	
zodiac-cancer	emoji social	crab,shell,protection,water,intuition,astrology,star sign,horoscope,constellation,celestial	
zodiac-capricorn	emoji social	goat,mountain,ambition,earth,discipline,astrology,star sign,horoscope,constellation,celestial	
zodiac-gemini	emoji social	twins,duality,communication,air,adaptability,astrology,star sign,horoscope,constellation,celestial	
zodiac-leo	emoji social	lion,crown,leadership,fire,confidence,astrology,star sign,horoscope,constellation,celestial	
zodiac-libra	emoji social	scales,balance,justice,air,harmony,astrology,star sign,horoscope,constellation,celestial	
zodiac-ophiuchus	emoji social	serpent,snake holder,healing,knowledge,astronomy,astrology,star sign,horoscope,constellation,celestial	
zodiac-pisces	emoji social	fish,duality,water,dreams,empathy,astrology,star sign,horoscope,constellation,celestial	
zodiac-sagittarius	emoji social	archer,arrow,exploration,fire,philosophy,astrology,star sign,horoscope,constellation,celestial	
zodiac-scorpio	emoji social	scorpion,stinger,intensity,water,transformation,astrology,star sign,horoscope,constellation,celestial	
zodiac-taurus	emoji social	bull,strength,stability,earth,endurance,astrology,star sign,horoscope,constellation,celestial	
zodiac-virgo	emoji social	virgin,maiden,harvest,precision,earth,analysis,astrology,star sign,horoscope,constellation,celestial	
zoom-in	accessibility design layout photography	plus,add,new,create,+,increase,increment,extra,insert,addition,added,magnifying glass	
zoom-out	accessibility design layout photography	minus,remove,delete,cancel,erase,subtract,reduce,clear,exclude,-,magnifying glass	`;
