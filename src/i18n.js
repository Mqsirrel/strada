// Lightweight Arabic (default, RTL) / English (LTR) localization.
// Zero network requests and zero external dependencies.

export const langCodes=['ar','en']
export const langNames=['العربية','English']

let current=0

export function getLang(){return current}
export function isRtl(){return current===0}

export function savedLang(key){
  try{
    const raw=globalThis.localStorage?.getItem(key)
    if(!raw)return 0
    const data=JSON.parse(raw)
    if(data&&typeof data.lang==='number'&&Number.isFinite(data.lang)){
      return Math.max(0,Math.min(1,Math.round(data.lang)))
    }
  }catch{}
  return 0
}

export function setLang(index){
  current=index===1?1:0
  const doc=globalThis.document
  if(doc?.documentElement){
    doc.documentElement.lang=langCodes[current]
    doc.documentElement.dir=current===0?'rtl':'ltr'
    if(typeof doc.title==='string')doc.title=t('docTitle')
  }
  return current
}

const strings={
  docTitle:['سترادا — باسو سيرا','STRADA — Passo Sera'],
  routeTitle:['باسو سيرا','Passo Sera'],
  canvasLabel:['لعبة قيادة سترادا','Strada driving game'],

  // Loader
  openingRoute:['جارٍ فتح الطريق','Opening the route'],
  loadingLandscape:['جارٍ تحميل المشهد','Loading the landscape'],
  preparingRoad:['جارٍ تجهيز الطريق','Preparing the road'],
  preparingLight:['جارٍ تجهيز الإضاءة','Preparing the light'],
  readyAt:['جاهز عند لاغو دي سيرا','Ready at Lago di Sera'],
  errWebgl:['ميزة WebGL 2 غير متوفرة. فعّل تسريع الرسوميات في المتصفح وأعد تحديث الصفحة.','WebGL 2 is unavailable. Enable graphics acceleration in your browser and refresh this page.'],
  errLoad:['تعذّر تحميل اللعبة. {msg}','The game could not load. {msg}'],
  errRefresh:['يرجى التحقق من ملفات اللعبة وإعادة التحديث.','Please check the game files and refresh.'],
  errContextLost:['توقفت الرسوميات مؤقتاً. بانتظار استعادة WebGL من المتصفح.','Graphics paused. Waiting for the browser to restore WebGL.'],

  // Boarding hints
  boardAria:['عناصر التحكم بالقيادة','Driving controls'],
  boardDrive:['قيادة','Drive'],
  boardSteer:['توجيه','Steer'],
  boardBrake:['كبح','Brake'],
  boardCamera:['كاميرا','Camera'],
  boardMenu:['القائمة','Menu'],

  // Sections & landmarks
  finishName:['بونتا ستيلا','Punta Stella'],

  // HUD
  hudPosition:['المركز','Position'],
  hudRouteAhead:['الطريق أمامك','Route ahead'],
  hudTimeTrial:['سباق الزمن','Time trial'],
  hudRoadRace:['سباق الطريق','Road race'],
  hudFreeDrive:['قيادة حرة','Free drive'],
  hudLead:['متقدم  ','Lead  '],
  hudNext:['التالي  ','Next  '],
  hudCruise:['مثبت السرعة','Cruise'],
  hudTour:['جولة','Tour'],
  hudSport:['رياضي','Sport'],
  hudRearAria:['اضغط مطوّلاً للنظر للخلف','Hold for rear view'],
  hudCameraAria:['تبديل الكاميرا','Change camera'],
  hudSoundAria:['تبديل الصوت','Toggle audio'],
  hudSoundTitle:['تبديل الصوت · M','Toggle audio · M'],
  hudPauseAria:['إيقاف مؤقت','Pause'],
  hudPauseTitle:['إيقاف مؤقت · Escape','Pause · Escape'],
  hudFpsDash:['— إطار/ث','— FPS'],
  hudFps:['{n} إطار/ث','{n} FPS'],

  // Units
  unitMph:['ميل/س','mph'],
  unitKmh:['كم/س','km/h'],
  unitMi:['ميل','mi'],
  unitKm:['كم','km'],
  unitFt:['قدم','ft'],
  unitM:['م','m'],
  unitSec:['ث','s'],

  // Touch controls
  touchGas:['دواسة الوقود','Accelerate'],
  touchBrake:['فرامل أو رجوع','Brake or reverse'],
  touchSlide:['اسحب يميناً أو يساراً للتوجيه','Slide left and right to steer'],
  touchLeft:['توجيه لليسار','Steer left'],
  touchRight:['توجيه لليمين','Steer right'],
  touchDown:['تخفيض الغيار','Shift down'],
  touchUp:['رفع الغيار','Shift up'],
  touchHand:['فرامل اليد','Handbrake'],

  // Alerts & toasts
  recoveringIn:['الاستعادة خلال {n} ث','Recovering in {n} s'],
  brakeHot:['حرارة الفرامل مرتفعة','Brake temperature high'],
  engineDamage:['تلف في المحرك','Engine damage'],
  wheelDamage:['تلف في العجلة','Wheel damage'],
  tapToRepair:['اضغط للإصلاح','Tap to repair'],
  pressToRepair:['اضغط R للإصلاح','Press R to repair'],
  tyreBurstOne:['انفجر إطار {wheel}','{wheel} tyre burst'],
  tyreBurstTwo:['انفجار إطارين','2 tyres burst'],
  tyreBurstMany:['انفجار {n} إطارات','{n} tyres burst'],
  tyreLow:['انخفاض ضغط {wheel}','{wheel} losing pressure'],
  fullscreenUnavailable:['ملء الشاشة غير متاح في هذا المتصفح','Fullscreen is unavailable in this browser'],
  exposing:['جارٍ الالتقاط…','Exposing…'],
  photoFailed:['تعذّر حفظ هذه الصورة','Could not save this photo'],
  cruiseOffRace:['مثبت السرعة معطّل أثناء السباقات','Cruise is off during races'],
  cruiseOffTrial:['مثبت السرعة معطّل أثناء سباق الزمن','Cruise is off during time trials'],
  impactPenalty:['اصطدام   +{n} ث','Impact   +{n} s'],
  repairedPenalty:['تم إصلاح السيارة   +{n} ث','Car repaired   +{n} s'],
  repaired:['تم إصلاح السيارة','Car repaired'],
  tooFastGear:['السرعة عالية جداً لهذا الغيار','Too fast for that gear'],

  // Menu titles
  page_lobby:['قيادة خاصة','Private drive'],
  page_duoFinish:['بونتا ستيلا','Punta Stella'],
  page_exitPair:['إنهاء القيادة؟','End drive?'],
  page_pause:['إيقاف مؤقت','Pause'],
  page_race:['سباق الطريق','Road race'],
  page_standings:['الترتيب','Standings'],
  page_endRace:['مغادرة السباق','Leave race'],
  page_settings:['الإعدادات','Settings'],
  page_garage:['المرآب','Garage'],
  page_workshop:['التخصيص','Design'],
  page_controls:['التحكم','Controls'],
  page_route:['المسار','The route'],
  page_lookouts:['بدايات بانورامية','Scenic starts'],
  page_viewpoint:['انتقال','Travel'],
  page_trial:['سباق الزمن','Time trial'],
  page_finish:['النهاية','Finish'],
  page_splits:['أزمنة المقاطع','Sector times'],
  page_restart:['إعادة البدء','Restart'],
  page_endTrial:['مغادرة التحدي','Leave trial'],
  page_travel:['انتقال','Travel'],
  page_bookmark:['متابعة','Continue'],

  // Menu rows & hints
  resume:['متابعة','Resume'],
  changeCar:['تغيير السيارة','Change car'],
  privateDrive:['قيادة خاصة','Private drive'],
  savedDrive:['قيادة محفوظة','Saved drive'],
  routeMap:['خريطة المسار','Route map'],
  leaveRace:['مغادرة السباق','Leave race'],
  leaveTrial:['مغادرة سباق الزمن','Leave time trial'],
  photoMode:['وضع التصوير','Photo mode'],
  settings:['الإعدادات','Settings'],
  controls:['التحكم','Controls'],
  restart:['إعادة البدء','Restart'],
  regroup:['تجميع','Regroup'],
  endPrivateDrive:['إنهاء القيادة الخاصة','End private drive'],
  driveHint:['قيادة','Drive'],
  selectHint:['اختيار','Select'],
  backHint:['رجوع','Back'],
  doneHint:['تم','Done'],
  repair:['إصلاح','Repair'],
  stopCruise:['إيقاف المثبّت','Stop cruise'],
  cruise:['مثبت السرعة','Cruise'],
  categoryHint:['الفئة','Category'],
  lessHint:['أقل','Less'],
  moreHint:['أكثر','More'],
  paintHint:['اللون','Paint'],
  rotateHint:['تدوير','Rotate'],
  prevHint:['السابق','Prev'],
  nextHint:['التالي','Next'],

  // Controls guide
  controllerDetail:[
    'وحدة التحكم · العصا اليسرى للتوجيه. الزنادان للوقود والفرامل. العصا اليمنى للالتفات أو اسحبها للأسفل للنظر للخلف. زرا LB وRB للتبديل في وضع المقابض. زر A لفرامل اليد، وY للكاميرا، وX للاستعادة، وMenu للإيقاف المؤقت. في وضع التصوير اضغط C للتبديل بين ثلاث كاميرات خارجية وأربع داخلية. استخدم F وG أو LB وRB للفتحة والتركيز.',
    'Controller · Left stick to steer. Triggers for throttle and brake. Right stick to look around or pull it down to look back. LB and RB shift in Paddles mode. A for the handbrake, Y for camera, X for recovery and Menu to pause. In Photo mode, press C to cycle through three exterior views and four cabin views. Use F and G or LB and RB for aperture and focus.'
  ],

  // Garage & Workshop
  garageOrigin:['فيرونا','Verona'],
  power:['القدرة','Power'],
  curbWeight:['الوزن','Curb weight'],
  topSpeed:['السرعة القصوى','Top speed'],
  hp:['حصان','hp'],
  kg:['كجم','kg'],
  customise:['تخصيص','Customise'],
  colourLabel:['اللون','Colour'],
  restoreOriginal:['استعادة الأصل','Restore original'],
  workshopNo:['رقم','Nº'],

  // Route & Lookouts
  routeHintEvent:['أنهِ السباق أو غادره للبدء من مقطع مختلف.','Finish or leave the event to start from a different section.'],
  routeHintFree:['اختر مقطعاً لبدء قيادة جديدة منه.','Choose a section to start a new drive there.'],
  startDrive:['ابدأ القيادة','Start drive'],
  back:['رجوع','Back'],

  // Race & Standings & Confirmations
  sixCarsTo:['ست سيارات إلى {name}','Six cars to {name}'],
  raceIntro:['ينطلق السباق مع دواسة الوقود. أول من يعبر خط النهاية يفوز. انتبه لمناطق الكبح المبللة والسيارات الأبطأ داخل الأنفاق.','Start on throttle. The first car across the line wins. Watch for wet braking zones and slower cars in the tunnels.'],
  startRace:['ابدأ السباق','Start race'],
  difficulty:['الصعوبة','Difficulty'],
  restartTitle:['العودة للبداية','Back to the start'],
  restartDesc:['سيؤدي هذا إلى إعادة المسار بالكامل من البداية.','This will restart the entire route.'],
  trialTitle:['طريق واحد. ستة مقاطع.','One road. Six sectors.'],
  trialDesc:['قد مسافة {km} كاملة إلى {name} ضد الساعة. حركة المرور ومثبت السرعة معطّلان. الاصطدامات والاستعادة تضيف وقتاً. يبدأ العداد مع دواسة الوقود.','Drive all {km} to {name} against the clock. Traffic and cruise are off. Impacts and recoveries add time. The clock starts on throttle.'],
  startTrial:['ابدأ سباق الزمن','Start time trial'],
  endRaceTitle:['التبديل للقيادة الحرة','Switch to free drive'],
  endRaceDesc:['إنهاء هذا السباق والمتابعة من هنا بسيارة سليمة.','End this race and continue from here in a repaired car.'],
  endTrialTitle:['التبديل للقيادة الحرة','Switch to free drive'],
  endTrialDesc:['إنهاء هذه المحاولة والمتابعة من هنا.','End this attempt and continue driving from here.'],
  bookmarkDesc:['استكمل عند {km} بسيارة {car}. ستبدأ متوقفاً بسيارة سليمة.','Pick up at {km} in the {car}. You’ll start parked with a repaired car.'],
  continueDrive:['متابعة القيادة','Continue drive'],
  travelDesc:['ابدأ قيادة جديدة هنا بسيارتك ولونك الحاليين.','Start a new drive here with your current car and paint.'],
  personalBest:['أفضل رقم شخصي','Personal best'],
  rival:['المنافس','Rival'],
  bestGhost:['أفضل شبح','Best ghost'],
  paceCar:['سيارة المعيار','Pace car'],
  offLabel:['إيقاف','Off'],

  // Finish
  winner:['الفائز','Winner'],
  placeOf:['المركز {n} من {total}','{n} of {total}'],
  raceAgain:['أعد السباق','Race again'],
  freeDrive:['قيادة حرة','Free drive'],
  newRecord:['رقم شخصي جديد','New personal best'],
  driveComplete:['اكتملت القيادة','Drive complete'],
  distance:['المسافة','Distance'],
  time:['الوقت','Time'],
  peakSpeed:['أعلى سرعة','Peak speed'],
  penalties:['العقوبات','Penalties'],
  overtakes:['التجاوزات','Overtakes'],
  retryTrial:['أعد المحاولة','Retry trial'],
  driveAgain:['قُد مجدداً','Drive again'],

  // Photo mode
  dragLook:['اسحب للنظر حولك','Drag to look around'],
  dragOrbit:['اسحب للدوران','Drag to orbit'],
  scrollZoom:['مرّر أو قرّب للتكبير','Scroll or pinch to zoom'],
  aperture:['فتحة العدسة','Aperture'],
  focusDist:['مسافة التركيز','Focus distance'],
  photoCam:['الكاميرا','Camera'],
  photoLight:['الإضاءة','Light'],
  photoSave:['حفظ الصورة','Save photo'],
  photoExit:['خروج','Exit'],

  // Classification
  colPos:['م','Pos'],
  colDriver:['السائق','Driver'],
  colCar:['السيارة','Car'],
  colGap:['الفارق','Gap'],
  colResult:['النتيجة','Result'],
  you:['أنت','You'],
  leader:['المتصدر','Leader'],
  level:['متعادل','Level'],
  left:[' متبقٍ',' left'],
  victory:['فوز','Victory'],
  pos2:['المركز 2','2nd place'],
  pos3:['المركز 3','3rd place'],
  pos4:['المركز 4','4th place'],
  pos5:['المركز 5','5th place'],
  pos6:['المركز 6','6th place'],

  // Sectors
  sectorWord:['المقطع','Sector'],
  colSector:['المقطع','Sector'],
  colTime:['الوقت','Time'],
  vsPrefix:['ضد ','vs '],
  bestRun:['أفضل جولة','Best run'],
  paceLabel:['المعيار','Pace'],
  topSpeedCol:['أعلى سرعة','Top speed'],
  totalRow:['الإجمالي','Total'],
  recordNote:['اللون الذهبي يشير إلى أسرع مقطع شخصي.','Gold marks a faster personal sector.'],
  idealCombined:['أفضل المقاطع مجتمعة','Best sectors combined'],

  // Trial ghost label
  ghostBest:['الأفضل','Best'],
  ghostPace:['المعيار','Pace'],

  // Settings lock reasons
  lockHost:['يضبطها المضيف','Set by host'],
  lockPair:['قيادة خاصة','Private drive'],
  lockTrial:['معطّل في التحدي','Off in trial'],
  lockRace:['معطّل في السباق','Off in race'],
  lockMotion:['تقليل الحركة','Reduced motion'],
  lockSlider:['للمنزلق فقط','Slider only'],
  lockUnavail:['غير متاح','Unavailable'],
  catsAria:['فئات الإعدادات','Settings categories'],

  // Settings values
  valLeft:['يسار','Left'],
  valRight:['يمين','Right'],

  // Duo / Private drive
  duoFinishDesc:['وصلت إلى المنارة. ابقَ متصلاً حتى يُنهي السائق الآخر القيادة، أو أنهِ القيادة لكلتا السيارتين.','You reached the lighthouse. Stay connected while the other car finishes, or end the drive for both cars.'],
  duoExitDesc:['سيعود كلا السائقين إلى الوضع الفردي.','Both drivers will return to solo mode.'],
  keepDriving:['استمر بالقيادة','Keep driving'],
  endForBoth:['إنهاء للجميع','End for both'],
  duoOffline:['افتح النسخة المتصلة من سترادا للانضمام إلى قيادة خاصة.','Open the online version of Strada to join a private drive.'],
  duoErrRequest:['تحقق من رمز الدعوة وحاول مجدداً.','Check the invitation code and try again.'],
  duoErrNetwork:['تعذّر الوصول إلى الغرفة. تحقق من اتصالك وحاول مجدداً.','Could not reach the lobby. Check your connection and try again.'],
  duoErrOffline:['الخادم الخاص غير متاح في هذه النسخة.','The private server is unavailable on this version.'],
  duoErrBusy:['توجد قيادة مفتوحة بالفعل. استبدالها يفصل كلا السائقين.','A drive is already open. Replacing it disconnects both drivers.'],
  duoErrAway:['انقطع اتصال السائق الآخر. انتظره أو أنشئ دعوة جديدة.','The second driver went offline. Wait for them or make a new invite.'],
  duoErrClosed:['هذه الدعوة مغلقة أو مكتملة أو منتهية الصلاحية. اطلب من المضيف دعوة جديدة.','This invitation is closed, full or expired. Ask the host for a new one.'],
  duoNeedCode:['أدخل الأحرف الـ12 من المضيف.','Enter the 12 characters from the host.'],
  duoNeedPass:['يحتاج هذا الجهاز إلى تصريح مضيف صالح.','This device needs a valid host pass.'],
  duoReady:['استعد','Ready'],
  duoConnecting:['جارٍ الاتصال','Connecting'],
  duoGo:['انطلق','Go'],
  duoJoining:['جارٍ الانضمام','Joining'],
  duoReconnecting:['جارٍ إعادة الاتصال','Reconnecting'],
  duoAtFinish:['عند النهاية','At the finish'],
  duoPaused:['متوقف','Paused'],
  duoRecovering:['جارٍ الاستعادة','Recovering'],
  duoAlongside:['بجانبك','Alongside'],
  duoAhead:[' أمامك',' ahead'],
  duoBehind:[' خلفك',' behind'],
  duoLost:['انقطع الاتصال. العودة للوضع الفردي.','Connection lost. Back in solo.'],
  duoEnded:['انتهت القيادة الخاصة','Private drive ended'],
  duoBackTogether:['عدتما معاً','Back together'],
  duoCopied:['تم نسخ رابط الدعوة','Invite link copied'],
  duoSelectCopy:['حدد رابط الدعوة لنسخه.','Select the invitation link to copy it.'],
  duoShareTitle:['سترادا · قيادة خاصة','Strada · Private drive'],
  duoCarUnavail:['السيارة غير متاحة. حاول مجدداً.','Car unavailable. Try again.'],
  duoForgetWarn:['ستحتاج إلى تصريح المضيف الأصلي لإنشاء دعوة أخرى.','You’ll need the original host pass to create another invitation.'],
  duoMyCar:['سيارتي','My car'],
  duoPreparing:['جارٍ تجهيز القيادة…','Preparing the drive…'],
  duoCheckScreens:['تحقق من الشاشتين','Check both screens'],
  duoWaitHost:['بانتظار المضيف','Waiting for the host'],
  duoHostConfirm:['ابدأ فقط إذا كان السائق الآخر يرى هذه الأرقام.','Start only if the other driver sees these digits.'],
  duoGuestConfirm:['اعرض هذه الأرقام للمضيف لتأكيد مكانك.','Show these digits to the host to confirm your place.'],
  duoStartTogether:['ابدأ معاً','Start together'],
  duoTwoDrivers:['سائقان','Two drivers'],
  duoInviteCode:['رمز الدعوة','Invitation code'],
  duoLeft:['متبقٍ','left'],
  duoCopyLink:['نسخ رابط الدعوة','Copy invite link'],
  duoShareInvite:['مشاركة الدعوة','Share invitation'],
  duoInviteUrlAria:['رابط الدعوة','Invitation link'],
  duoCancelInvite:['إلغاء الدعوة','Cancel invitation'],
  duoLeaveLobby:['مغادرة الغرفة','Leave lobby'],
  duoJoinBtn:['طلب الانضمام','Request to join'],
  duoHostInstead:['الاستضافة بدلاً من ذلك','Host instead'],
  duoJoinHelp:['أدخل الرمز أو افتح رابط الدعوة. سترى أربعة أرقام متطابقة قبل انضمام أي سيارة للطريق.','Enter a code or open an invite link. You’ll see four matching digits before either car joins the road.'],
  duoReplace:['استبدال القيادة المفتوحة','Replace open drive'],
  duoCreate:['إنشاء دعوة','Create invitation'],
  duoStart:['البداية','Start'],
  duoSavedDevice:['محفوظ على هذا الجهاز','Saved on this device'],
  duoRemember:['تذكر هذا الجهاز','Remember this device'],
  duoJoinCode:['انضم برمز','Join with code'],
  duoForgetNow:['احذف الآن','Forget now'],
  duoForgetPass:['حذف تصريح المضيف','Forget host pass'],
  duoHostHelp:['سيارتان على طريق خاص. يرى كلاكما طقسك وإضاءتك.','Two cars on a private road. Both see your weather and lighting.']
}

export function t(key,vars){
  const pair=strings[key]
  let s=pair?pair[current]:key
  if(vars)for(const k in vars)s=s.replaceAll('{'+k+'}',String(vars[k]))
  return s
}

const sectionNames=[
  ['لاغو دي سيرا','Lago di Sera'],
  ['بوسكو فيردي','Bosco Verde'],
  ['سان لوكا','San Luca'],
  ['فال دي روكا','Val di Rocca'],
  ['باسو ديلي أكويلي','Passo delle Aquile'],
  ['كوستا دورو','Costa d’Oro']
]
export function sectionName(index){
  const pair=sectionNames[index]
  return pair?pair[current]:''
}

const lookoutCopy=[
  ['قرية البحيرة','اتبع الواجهة المائية بمحاذاة البيوت الحجرية.','Lakeside village','Follow the waterfront past the stone houses.'],
  ['قلعة الجزيرة','انظر يساراً عبر الماء من الجسر نحو روكا ديل أيروني.','Island fortress','Look left across the water from the viaduct to Rocca dell’Airone.'],
  ['شلالات الغابة','يهبط الشلال نحو الجدول على اليمين خلف الحاجز الخشبي.','Forest falls','The cascade drops into the creek on the right, beyond the timber rail.'],
  ['ساحة سان لوكا','مرّ بالنافورة في وسط سان لوكا القديم.','San Luca square','Pass the fountain in the old centre of San Luca.'],
  ['الميناء القديم','انظر نحو القوارب وحوض السفن المقبّب على اليسار.','Old harbour','Look toward the boats and the vaulted boatyard on the left.'],
  ['الجسر المرتفع','اخرج من بين الأشجار نحو العبور الطويل فوق فال دي روكا.','High viaduct','Drive out of the trees onto the long crossing above Val di Rocca.'],
  ['خط التلفريك','شاهد العربات تعبر فوق الممر الثلجي.','Gondola line','Watch the cabins cross above the snowy pass.'],
  ['المرصد','انظر يساراً نحو التلسكوب المتحرك داخل القبة الزنكية.','Observatory','Look left at the moving telescope inside the zinc dome.'],
  ['عبور الغروب','خذ المنحنى المرتفع بمحاذاة كوستا دورو نحو الساحل.','Sunset crossing','Take the elevated curve along Costa d’Oro toward the coast.'],
  ['بونتا ستيلا','ادخل المنعطف الأخير بجوار المنارة وضوئها الدوّار.','Punta Stella','Roll into the final bend beside the lighthouse and its turning beacon.']
]
export function lookoutText(index){
  const row=lookoutCopy[index]
  return current===0?{name:row[0],description:row[1]}:{name:row[2],description:row[3]}
}

const plateMap={
  'Starting grid':['خط البداية','Starting grid'],
  'Lago di Sera':['لاغو دي سيرا','Lago di Sera'],
  'Passo delle Aquile':['باسو ديلي أكويلي','Passo delle Aquile']
}
export function plateText(s){
  const pair=plateMap[s]
  return pair?pair[current]:s
}

const wheelNames=[
  ['الأمامي الأيسر','Front left'],
  ['الأمامي الأيمن','Front right'],
  ['الخلفي الأيسر','Rear left'],
  ['الخلفي الأيمن','Rear right']
]
export function wheelLabel(i){return wheelNames[i][current]}

const carTypes=[
  ['6 أسطوانات متقابلة ثنائي التوربو','Twin-turbo flat six'],
  ['10 أسطوانات تنفس طبيعي','Naturally aspirated V10'],
  ['6 أسطوانات توربو','Turbocharged V6']
]
export function carType(id){return carTypes[id]?.[current]||''}

const colourNames=[
  ['تيتانيوم','Titanium'],['قرمزي','Vermilion'],['أصفر جيالو','Giallo'],['أخضر ألبي','Alpine'],
  ['بورسلان','Porcelain'],['منتصف الليل','Midnight'],['ريفييرا','Riviera'],['بارولو','Barolo']
]
export function colourName(i){return colourNames[i]?.[current]||''}

const liveryAr=['سادة','خطان متوازيان','تارغا','ثلاثي الألوان']
const finishAr=['لامع','مطفي حريري','لؤلؤي']
const rimAr=['المصنع','فضي','برونزي','غرافيت']
export function designOptionName(slot,index,fallback){
  if(current===1)return fallback
  return [liveryAr,finishAr,rimAr][slot]?.[index]??fallback
}
export function designSlotName(slot){
  return [['التخطيط','الطلاء','الجنوط'],['Livery','Finish','Wheels']][current][slot]
}

const labelLists={
  lang:langNames,
  steering:[['منزلق','أزرار'],['Slider','Buttons']],
  reach:[['قصير','قياسي','طويل'],['Short','Standard','Long']],
  controlSize:[['صغير','متوسط','كبير'],['Small','Medium','Large']],
  contrast:[['خفيف','قياسي','قوي'],['Subtle','Standard','Strong']],
  layout:[['كامل','مبسّط'],['Full','Minimal']],
  difficulty:[['هاوي','محترف'],['Club','Pro']],
  quality:[['تلقائي','منخفض','متوسط','عالي','فائق','أقصى'],['Auto','Low','Medium','High','X-High','Ultra']],
  frameLimit:[['60 إطار','30 إطار','الشاشة'],['60 FPS','30 FPS','Display']],
  sky:[['الرحلة','بعد الظهر','الغروب'],['Journey','Afternoon','Sunset']],
  weather:[['متقلّب','بعد المطر','مطر','جاف'],['Changing','After rain','Rain','Dry']],
  camera:[['مطاردة','واسعة','غطاء المحرك','المصد','المقصورة'],['Chase','Wide','Hood','Bumper','Cockpit']],
  assist:[['جولة','رياضي'],['Tour','Sport']],
  gearbox:[['تلقائي','مقابض'],['Automatic','Paddles']],
  rival:[['تلقائي','سيارة المعيار','إيقاف'],['Auto','Pace car','Off']]
}
export function optionLabels(key){
  if(key==='lang')return langNames
  return labelLists[key]?.[current]
}

const photoLabelsData=[
  ['مطاردة','ثلاثة أرباع','المقدمة','السائق','الراكب','المقود','الكونسول الوسطي'],
  ['Chase','Three-quarter','Nose','Driver','Passenger','Steering wheel','Centre console']
]
export function photoLabel(i){return photoLabelsData[current][i]}

const aperturesData=[
  ['عمق كامل','ƒ/2.8','ƒ/1.4'],
  ['Deep focus','ƒ/2.8','ƒ/1.4']
]
export function apertureLabel(i){return aperturesData[current][i]}

const focusData=[
  ['السيارة','المشهد'],
  ['Car','Landscape']
]
export function focusLabel(i){return focusData[current][i]}

const cabinFocusData=[
  ['المقود','المشهد','العدادات','ناقل الحركة'],
  ['Wheel','Landscape','Dials','Selector']
]
export function cabinFocusLabel(i){return cabinFocusData[current][i]}

export const settingsGroupsAr=[
  ['الرسوميات',[
    ['lang','اللغة','التبديل بين العربية والإنجليزية.'],
    ['quality','الجودة','ترسم التفاصيل الأعلى المزيد من الأشجار والصخور وتفاصيل الطريق البعيدة.'],
    ['dynamic','الدقة التكيفية','تضبط الدقة أثناء القيادة للحفاظ على سلاسة الصورة.'],
    ['frameLimit','حد الإطارات','يتبع خيار الشاشة معدل تحديث شاشتك.'],
    ['motion','ضبابية الحركة','تُنعّم الطريق والمشهد عند السرعات العالية.'],
    ['fps','إظهار الإطارات','تعرض معدل الإطارات المتوسط في الزاوية.'],
    ['fullscreen','ملء الشاشة','استخدام كامل الشاشة عند دعم المتصفح.']
  ]],
  ['القيادة',[
    ['assist','التحكم','يساعد وضع الجولة على حفظ المسار. يمنح الوضع الرياضي العجلات الخلفية حرية أكبر للانزلاق.'],
    ['gearbox','ناقل الحركة','بدّل الغيارات يدوياً بالمقابض أو دع الناقل يختار تلقائياً.'],
    ['traffic','حركة المرور','إضافة سيارات عابرة ومقابلة في القيادة الحرة.'],
    ['rival','منافس الزمن','اتبع أفضل جولة لك أو سيارة المعيار.'],
    ['cinematic','كاميرا الاصطدام','تبطّئ المشهد لحظياً بعد اصطدام قوي.'],
    ['vibration','اهتزاز وحدة التحكم','الشعور بحِمل التوجيه والاصطدامات على الوحدات المدعومة.']
  ]],
  ['العرض',[
    ['camera','الكاميرا','اختر زاوية الجلوس. بدّل الكاميرا أثناء القيادة بزر C.'],
    ['hands','قفازات السائق','إظهار يدي السائق داخل المقصورة.'],
    ['sky','الإضاءة','تغيّر الرحلة زاوية الشمس أثناء تقدمك على الطريق.'],
    ['weather','الطقس','يغيّر المطر الرؤية وحرارة الطريق وتماسك الإطارات.'],
    ['layout','العدادات','يُخفي الوضع المبسّط خريطة المسار ومقياس الدوران.'],
    ['imperial','السرعة والمسافة','استخدم الميل وmph أو الكيلومتر وkm/h.']
  ]],
  ['الصوت',[
    ['muted','الصوت','كتم الصوت بالكامل أو استعادته.'],
    ['sfx','المحرك والطريق','ضبط صوت المحرك والمرور والطقس والاصطدامات.']
  ]],
  ['اللمس',[
    ['steering','التوجيه','اسحب لتوجيه دقيق، أو اضغط مطوّلاً على زري اليمين واليسار.'],
    ['reach','مدى التوجيه','المدى القصير يحتاج حركة إبهام أقل لبلوغ أقصى التفاف.'],
    ['leftPedals','موضع الدواسات','تبديل التوجيه والدواسات للقيادة باليد اليسرى.'],
    ['controlSize','حجم الأزرار','اختر أحجام لمس تناسب يديك.'],
    ['contrast','الوضوح','ضبط تباين عناصر التحكم فوق الطريق.']
  ]]
]

export function keyboardRows(){
  if(current===1)return [
    ['Accelerate',['W','↑']],['Brake / Reverse',['S','↓']],['Steer',['A','D','←','→']],
    ['Handbrake',['Space']],['Paddles down / up',['Z','X']],['Recover & repair',['R']],
    ['Camera',['C']],['Look left / right',['Q','E']],['Look back',['B']],
    ['Cruise',['V']],['Photo mode',['P']],['Toggle HUD',['H']],
    ['Toggle sound',['M']],['Fullscreen',['F']],['Pause',['Esc']]
  ]
  return [
    ['الوقود',['W','↑']],['الفرامل / الرجوع',['S','↓']],['التوجيه',['A','D','←','→']],
    ['فرامل اليد',['Space']],['خفض / رفع الغيار',['Z','X']],['استعادة وإصلاح',['R']],
    ['الكاميرا',['C']],['النظر يساراً / يميناً',['Q','E']],['النظر للخلف',['B']],
    ['مثبت السرعة',['V']],['وضع التصوير',['P']],['إظهار/إخفاء الواجهة',['H']],
    ['كتم/تشغيل الصوت',['M']],['ملء الشاشة',['F']],['إيقاف مؤقت',['Esc']]
  ]
}

export function touchGuideRows(sliding){
  if(current===1)return [
    ['steer','Steer',sliding?'Slide the wheel left or right. Release to centre it.':'Hold either direction. Slide between the two buttons to turn.'],
    ['brake','Pedals','Press the tall pedal for power or the wide one to brake. Hold the brake at a stop to reverse. Slide down to ease off.'],
    ['rear','Cameras','Tap the viewfinder to switch views. Hold the mirror to look behind you.'],
    ['tune','Customise','Open Settings and select Touch to move the pedals or change steering and control size.'],
    ['restart','Repair','Tap a damage warning to repair your car. You can also choose Repair from Pause.']
  ]
  return [
    ['steer','التوجيه',sliding?'اسحب المقود يميناً أو يساراً. اتركه ليعود تلقائياً للمنتصف.':'اضغط مطوّلاً على أي اتجاه، أو مرّر إبهامك بين الزرين للانعطاف.'],
    ['brake','الدواسات','اضغط الدواسة الطويلة للتسارع أو العريضة للكبح. استمر بالضغط على الفرامل عند التوقف للرجوع، واسحب للأسفل لتخفيف الضغط.'],
    ['rear','الكاميرات','اضغط زر الكاميرا للتبديل بين الزوايا، واضغط مطوّلاً على المرآة للنظر للخلف.'],
    ['tune','التخصيص','افتح الإعدادات واختر «اللمس» لنقل الدواسات أو تعديل التوجيه وحجم الأزرار.'],
    ['restart','الإصلاح','اضغط على تحذير التلف لإصلاح سيارتك، أو اختر «إصلاح» من قائمة الإيقاف المؤقت.']
  ]
}
