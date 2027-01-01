/** The main idea of each web module in Hindi. Technical words stay in English, as in class. */
export const WEB_HINDI: Record<string, string> = {
  "html-1":
    "HTML page का ढाँचा बनाता है, जैसे घर में दीवारें। हर चीज़ एक tag में लिखी जाती है: खुलता tag, बीच में content, फिर बंद होता tag। याद रखिए: जो दिखता है वह <body> में होता है, page की जानकारी <head> में।",
  "html-2":
    "Heading h1 से h6 तक होती हैं, जैसे किताब में अध्याय और उसके हिस्से। Heading को size के लिए नहीं, मतलब के लिए चुनिए; size बाद में CSS से बदलता है। एक page पर एक ही h1 रखिए।",
  "html-3":
    "<a> से link बनता है और href बताता है कि कहाँ जाना है। <img> में src तस्वीर का पता है और alt वह बात है जो तस्वीर न खुलने पर या screen reader को सुनाई देती है। alt हमेशा लिखिए।",
  "html-4":
    "जहाँ क्रम मायने रखता है वहाँ <ol>, नहीं तो <ul>; हर चीज़ <li> में। Table सिर्फ़ उस data के लिए है जिसमें rows और columns सच में हों, जैसे marks की सूची। Layout बनाने के लिए table मत लीजिए।",
  "html-5":
    "Form user से जानकारी लेता है। हर input के साथ एक label जोड़िए: label का for और input का id एक जैसा हो। name वह चाबी है जिससे value server तक पहुँचती है; name न हो तो value जाती ही नहीं।",
  "html-6":
    "<header>, <nav>, <main>, <footer> जैसे tags बताते हैं कि page का कौन सा हिस्सा क्या है। दिखने में वे <div> जैसे ही हैं, पर Google और screen reader को मतलब समझ आता है। जहाँ सही नाम का tag हो, वहाँ <div> मत लगाइए।",
  "html-7":
    'Browser ख़ुद कई जाँच कर देता है: required, type="email", minlength, pattern। इससे user को ग़लती तुरंत दिखती है। पर इसे कोई भी हटा सकता है, इसलिए server पर दोबारा जाँच ज़रूरी है।',
  "html-8":
    "<video> और <audio> में controls लगाने से play का button आता है। एक से ज़्यादा <source> दीजिए ताकि browser अपनी पसंद का format चुन ले। Video में subtitles के लिए <track> होता है; आवाज़ के साथ autoplay मत कीजिए।",
  "html-9":
    "Page ऐसा हो कि बिना mouse के और बिना देखे भी चले। इसके लिए सही tags, label, alt और रंगों में अच्छा फ़र्क़ काफ़ी दूर तक ले जाते हैं। ख़ुद जाँचिए: mouse छोड़कर सिर्फ़ Tab key से page चलाइए।",
  "html-10":
    "<title> और meta description वही दो बातें हैं जो Google के result में दिखती हैं। Open Graph tags तय करते हैं कि WhatsApp पर link भेजने से कौन सी तस्वीर और शीर्षक दिखे। हर page का title अलग रखिए।",
  "html-11":
    'Page धीमा अक्सर बड़ी तस्वीरों और रोकने वाली scripts से होता है। तस्वीर को सही size में दीजिए, नीचे की तस्वीरों पर loading="lazy" और script पर defer लगाइए। width और height लिखने से page खुलते समय उछलता नहीं।',
  "html-12":
    "ARIA screen reader को वह बताता है जो HTML नहीं बता पाता, जैसे menu खुला है या बंद। पहला नियम: अगर असली <button> से काम चलता है तो ARIA मत लगाइए। जो चीज़ click होती है, वह Enter और Space से भी चलनी चाहिए।",
  "html-13":
    "कई page की site में हर page का अपना file होता है और वे links से जुड़ते हैं। Folder के हिसाब से रास्ता लिखिए: ../ का मतलब एक folder ऊपर। Menu हर page पर एक जैसा रखिए, नहीं तो लोग खो जाते हैं।",

  "git-1":
    "Git आपके काम की photo खींचता रहता है; हर photo एक commit है। git add चुनता है कि photo में क्या आएगा, git commit photo खींच देता है। छोटे commit कीजिए और message में लिखिए कि क्या बदला और क्यों।",
  "git-2":
    "Branch आपके code की अलग copy जैसी है जहाँ आप बेफ़िक्र प्रयोग कर सकते हैं। असल में branch बस एक commit की ओर इशारा है, इसलिए बनाना मुफ़्त है। हर नए काम के लिए नई branch लीजिए।",
  "git-3":
    "Git आपके computer पर है, GitHub उसी की copy internet पर रखता है। git push ऊपर भेजता है, git pull नीचे लाता है। Password या API key कभी push मत कीजिए; एक बार गई तो उसे बदलना ही पड़ेगा।",
  "git-4":
    "Pull request का मतलब है: मेरा काम देख लीजिए, फिर main में जोड़ दीजिए। छोटी PR जल्दी और अच्छे से पढ़ी जाती है। Description में लिखिए कि क्या बदला, क्यों, और जाँचा कैसे।",
  "git-5":
    "जब दो लोग एक ही line अलग तरह से बदल दें तो conflict आता है। Git दोनों रूप दिखा देता है और फ़ैसला आपका होता है। निशान <<<<<<< और >>>>>>> हटाकर सही code रखिए, चलाकर देखिए, फिर commit कीजिए।",
  "git-6":
    "Team में नियम तय होने चाहिए: main हमेशा चलती हालत में हो, काम branch पर हो, और बिना review कुछ न जुड़े। जो commit साझा हो चुका है उसका इतिहास मत बदलिए, नहीं तो बाक़ी सबका काम उलझेगा।",
  "git-7":
    "GitHub Actions हर push पर आपके tests अपने आप चला देता है, जैसे exam से पहले हर कॉपी की जाँच। नियम एक YAML file में लिखे होते हैं। लाल निशान आए तो merge मत कीजिए, पहले वजह ढूँढिए।",

  "css-1":
    "Selector बताता है कि style किस पर लगे। एक ही चीज़ पर दो rules हों तो ज़्यादा specific जीतता है: id, फिर class, फिर tag। बराबर हों तो बाद में लिखा rule जीतता है।",
  "css-2":
    "रंग में सबसे ज़रूरी बात है लिखाई और पीछे के रंग का फ़र्क़, ताकि धूप में भी पढ़ा जाए। Text के size के लिए rem लीजिए, ताकि user की अपनी setting मानी जाए। line-height 1.5 के आसपास पढ़ना आसान करती है।",
  "css-3":
    "हर element एक डिब्बा है: अंदर content, उसके चारों ओर padding, फिर border, बाहर margin। padding डिब्बे के अंदर की जगह है, margin दो डिब्बों के बीच की। box-sizing: border-box लगाने से width का हिसाब सीधा रहता है।",
  "css-4":
    "block पूरी line ले लेता है, inline उतनी ही जगह जितनी चाहिए। position: relative अपनी जगह से खिसकाता है, absolute सबसे पास के positioned डिब्बे से नापता है, fixed screen से चिपकता है, sticky scroll पर रुक जाता है।",
  "css-5":
    "Flexbox चीज़ों को एक line में सजाता है। justify-content मुख्य दिशा में जगह बाँटता है, align-items उसके आड़े। flex: 1 का मतलब: बची हुई जगह मुझे दे दो।",
  "css-6":
    "Grid rows और columns दोनों में सजाता है, जैसे कॉपी का चौख़ाना। fr का मतलब बची जगह का हिस्सा है। repeat(auto-fit, minmax(200px, 1fr)) से cards ख़ुद तय कर लेते हैं कि एक line में कितने आएँ।",
  "css-7":
    "एक ही page phone और laptop दोनों पर ठीक दिखे, इसे responsive कहते हैं। पहले छोटी screen के लिए लिखिए, फिर media query से बड़ी के लिए जोड़िए। तय width की जगह %, max-width और minmax लीजिए।",
  "css-8":
    "transition एक हालत से दूसरी तक धीरे-धीरे ले जाता है, animation में @keyframes से कई पड़ाव होते हैं। transform और opacity को ही animate कीजिए, ये हल्के हैं। जो लोग कम हलचल चाहते हैं उनके लिए prefers-reduced-motion मानिए।",
  "css-9":
    "--brand जैसा नाम बनाइए और var(--brand) से हर जगह लगाइए। रंग एक जगह बदला तो पूरी site बदल गई। Dark theme बस इन्हीं नामों की दूसरी values है।",
  "css-10":
    "CSS बढ़ने पर डर यह होता है कि एक जगह बदला और दूसरी जगह टूटा। एक ही class स्तर के selectors रखिए, नाम काम के हिसाब से दीजिए और !important से बचिए। हर हिस्से की style उसी के पास रखिए।",
  "css-11":
    "आज का CSS वह सब कर लेता है जिसके लिए पहले JavaScript चाहिए थी: container queries डिब्बे की चौड़ाई देखती हैं, :has() अंदर देखकर बाहर style लगाता है, clamp() size को दो सीमाओं में रखता है।",

  "js-1":
    'Variable एक नाम लगा डिब्बा है जिसमें value रहती है। const उसके लिए जो दोबारा नहीं बदलेगा, let उसके लिए जो बदलेगा। "5" और 5 अलग हैं: पहला लिखाई है, दूसरा नंबर, इसलिए "5" + 1 से "51" बनता है।',
  "js-2":
    'if शर्त सच होने पर ही अंदर का काम करता है, नहीं तो else। बराबरी के लिए === लीजिए क्योंकि == चुपके से type बदल देता है। 0, "", null, undefined और NaN झूठ माने जाते हैं।',
  "js-3":
    "Loop एक काम को बार-बार करता है। for तब जब गिनती पता हो, while तब जब बस शर्त पता हो। हर चक्कर में कुछ बदलना चाहिए, नहीं तो loop कभी रुकेगा नहीं।",
  "js-4":
    "Function एक नाम दिया हुआ काम है, जैसे mixer: कुछ डालिए, कुछ निकलेगा। जो डालते हैं वह argument, जो निकलता है वह return। return भूल गए तो undefined मिलेगा।",
  "js-5":
    "Array एक क़तार है और गिनती 0 से शुरू होती है। map हर चीज़ को बदलता है, filter चुनता है, reduce सबको मिलाकर एक बनाता है। ये तीनों नया array देते हैं; sort और push असली को ही बदलते हैं।",
  "js-6":
    "Object में नाम और value की जोड़ियाँ होती हैं, जैसे ID card: name, roll, branch। दो variables एक ही object की ओर इशारा कर सकते हैं, तब एक से बदला तो दूसरे में भी दिखेगा। नई copy के लिए { ...student } लिखिए।",
  "js-7":
    "Browser HTML को एक पेड़ की तरह याद रखता है, वही DOM है। querySelector से चीज़ ढूँढिए, textContent से लिखाई बदलिए। User की दी हुई लिखाई innerHTML में मत डालिए, उसमें script छुपी हो सकती है।",
  "js-8":
    "Event का मतलब कुछ हुआ: click, key दबी, form भेजा। addEventListener कहता है: जब यह हो, तो यह function चलाओ। Event ऊपर की ओर भी जाता है, इसलिए एक बड़ी list पर एक ही listener काफ़ी है।",
  "js-9":
    "कुछ काम समय लेते हैं, जैसे server से जवाब। JavaScript रुककर इंतज़ार नहीं करता; Promise एक टोकन देता है कि नतीजा बाद में आएगा। await उस टोकन के पूरा होने तक उसी function को रोकता है, पूरे page को नहीं।",
  "js-10":
    "fetch server से data माँगता है और जवाब JSON में आता है। fetch 404 पर ख़ुद error नहीं देता, इसलिए response.ok ज़रूर देखिए। हर माँग की तीन हालतें दिखाइए: आ रहा है, आ गया, नहीं आया।",
  "js-11":
    "Module में code को अलग files में बाँटते हैं: export से देते हैं, import से लेते हैं। npm दूसरों का बना code लाता है, और Vite जैसे tools सबको जोड़कर browser के लिए तैयार करते हैं। package-lock वही version पक्का रखता है।",
  "js-12":
    "Test एक छोटा program है जो आपके program को जाँचता है: यह दिया तो यह आना चाहिए। आसान मामले के साथ किनारे वाले भी जाँचिए: ख़ाली list, 0, ग़लत input। फिर code बदलने में डर नहीं लगता।",

  "react-1":
    "Component page का एक टुकड़ा है जिसे आप एक function की तरह लिखते हैं और बार-बार लगाते हैं, जैसे LEGO। वह JSX लौटाता है जो HTML जैसा दिखता है पर JavaScript है। नाम बड़े अक्षर से शुरू कीजिए।",
  "react-2":
    "Props बाहर से मिलते हैं और बदले नहीं जाते; state component की अपनी याद है। State को सीधे मत बदलिए, setCount से बदलिए, तभी React page दोबारा बनाता है। पुराने पर आधारित हो तो setCount(c => c + 1)।",
  "react-3":
    "List दिखाने के लिए map लगाइए और हर चीज़ को key दीजिए, ताकि React पहचान सके कि कौन सी कौन है। key के लिए data का अपना id लीजिए, index नहीं। शर्त पर दिखाने के लिए && या ? : आता है।",
  "react-4":
    "Controlled input में लिखाई state में रहती है: value state से आती है और onChange state बदलता है। Submit पर preventDefault कीजिए, नहीं तो page दोबारा खुल जाएगा। ग़लती input के पास ही बताइए।",
  "react-5":
    "useEffect तब चलता है जब page बन चुका हो; data यहीं से मँगाइए। दूसरी list बताती है कि किसके बदलने पर दोबारा चले। पुराना जवाब बाद में आ जाए तो उसे छोड़ना भी सिखाइए, नहीं तो ग़लत data दिखेगा।",
  "react-6":
    "Routing में URL बदलता है पर पूरा page दोबारा नहीं आता। हर रास्ते का एक component होता है और :id जैसा हिस्सा URL से पढ़ा जाता है। <a> की जगह Link लीजिए, और न मिले हुए रास्ते के लिए भी एक page रखिए।",
  "react-7":
    "State बदलने पर component और उसके बच्चे दोबारा चलते हैं; अक्सर यह ठीक है। पहले Profiler से नापिए, फिर memo या useMemo लगाइए। सबसे सस्ता उपाय: state को उतना ही नीचे रखिए जहाँ उसकी ज़रूरत है।",
  "react-8":
    "Test वैसे लिखिए जैसे user काम करता है: button को उसके नाम से ढूँढिए, click कीजिए, देखिए क्या दिखा। अंदर की state मत जाँचिए, वह बदल सकती है। इससे test तभी टूटता है जब सच में कुछ टूटा हो।",
  "react-9":
    "पूरे project में पहले तय कीजिए कि कौन सा data कहाँ रहेगा, फिर page को components में बाँटिए। एक छोटा रास्ता पहले पूरा चलाइए, फिर बाक़ी जोड़िए। आख़िर में ख़ाली, loading और error वाली हालतें देखिए।",

  "next-1":
    "Next.js में folder ही रास्ता है: app/about/page.tsx यानी /about। अलग से routing नहीं लिखनी पड़ती। page.tsx न हो तो वह folder रास्ता नहीं बनता।",
  "next-2":
    "layout.tsx वह हिस्सा है जो page बदलने पर भी टिका रहता है, जैसे menu। Layout एक के अंदर एक हो सकते हैं। Link से जाने पर बस बदला हुआ हिस्सा आता है, इसलिए तेज़ लगता है।",
  "next-3":
    "[id] नाम का folder URL के बदलते हिस्से को पकड़ता है: /products/12 में id 12 है। वही id params से मिलती है। जो चीज़ मिली ही नहीं उसके लिए notFound() बुलाइए, ख़ाली page मत दिखाइए।",
  "next-4":
    'Component शुरू से server पर चलते हैं और उनका code browser तक नहीं जाता। जहाँ click, state या browser की चीज़ चाहिए, वहीं "use client" लिखिए। इसे पेड़ में जितना नीचे रखेंगे, page उतना हल्का रहेगा।',
  "next-5":
    "Server component में सीधे await करके data ला सकते हैं, useEffect नहीं चाहिए। तय कीजिए कि data कितनी देर तक पुराना चल सकता है; उसी से cache और revalidate चुनते हैं। कई चीज़ें चाहिए तो Promise.all से साथ मँगाइए।",
  "next-6":
    "route.ts में GET और POST नाम के functions लिखकर अपना छोटा API बन जाता है। आने वाला data जाँचिए और सही status दीजिए: 201 बना, 400 ग़लत माँग, 404 नहीं मिला। अपने ही page के लिए अक्सर इसकी ज़रूरत नहीं पड़ती।",
  "next-7":
    "Server action एक function है जो server पर चलता है पर form से सीधे जुड़ जाता है। यह बाहर से भी बुलाया जा सकता है, इसलिए login और input की जाँच इसके अंदर ही कीजिए। काम के बाद revalidatePath से page ताज़ा कीजिए।",
  "next-8":
    "next/image तस्वीर को सही size और format में देता है और उसकी जगह पहले से रखता है। सबसे ऊपर वाली बड़ी तस्वीर को priority दीजिए। नापिए LCP, CLS और INP से, अंदाज़े से नहीं।",
  "next-9":
    "पूरे project में पहले routes का नक़्शा बनाइए, फिर हर page पर सोचिए कि कौन सा हिस्सा server पर रहेगा। loading.tsx और error.tsx से इंतज़ार और ग़लती दोनों सँभलती हैं। Secrets server पर ही रखिए, NEXT_PUBLIC_ सबको दिखता है।",

  "ng-1":
    "Angular में component तीन चीज़ों का जोड़ है: class में data, template में HTML, और style। {{ name }} class की value page पर दिखाता है, (click) उल्टा page से class तक ख़बर लाता है।",
  "ng-2":
    "Input से माँ component बच्चे को data देता है, output से बच्चा ख़बर वापस भेजता है। Signal एक ऐसी value है जो बदलने पर page को ख़ुद बता देती है। computed() दूसरे signals से बनी value रखता है।",
  "ng-3":
    "@if शर्त पर दिखाता है, @for list दोहराता है और @switch कई में से एक चुनता है। @for में track ज़रूर दीजिए ताकि Angular हर चीज़ को पहचाने। @empty ख़ाली list के लिए है।",
  "ng-4":
    "Reactive form में form का पूरा ढाँचा class में बनता है, इसलिए जाँचना और test करना आसान है। Validators बताते हैं कि क्या ज़रूरी है। ग़लती तभी दिखाइए जब user उस ख़ाने को छू चुका हो।",
  "ng-5":
    "HttpClient Observable देता है: subscribe किए बिना माँग जाती ही नहीं। async pipe ख़ुद subscribe और unsubscribe कर देता है। Error के लिए catchError लगाइए और user को बताइए कि अब क्या करे।",
  "ng-6":
    "Routes की list बताती है कि किस URL पर कौन सा component आए, और <router-outlet> वह जगह है जहाँ वह दिखता है। loadComponent से page तभी आता है जब खुले। Guard तय करता है कि कौन अंदर जा सकता है।",
  "ng-7":
    "Service वह class है जो कई components का साझा काम रखती है, जैसे cart। inject() उसे माँगता है और Angular एक ही copy सबको देता है। Component दिखाने का काम करे, सोचने का काम service में रखिए।",
  "ng-8":
    "Pipe दिखाने से पहले value सजाता है: {{ price | currency:'INR' }}। OnPush लगाने से Angular तभी देखता है जब input या signal बदले। Template में भारी function मत बुलाइए, वह बार-बार चलेगा।",
  "ng-9":
    "पूरे project में हर feature का अपना folder रखिए: उसके components, service और routes साथ। पहले data की class और service बनाइए, फिर page। अंत में loading, ख़ाली और error वाली हालतें पूरी कीजिए।",

  "vue-1":
    "Vue की .vue file में template, script और style साथ रहते हैं। {{ name }} value दिखाता है, और :src जैसे दो बिंदु attribute को data से जोड़ते हैं। @click click पर function चलाता है।",
  "vue-2":
    "Props माँ से आते हैं और बच्चा उन्हें नहीं बदलता; बदलना हो तो emit से ख़बर भेजता है। ref() state बनाता है; script में count.value लिखिए, template में सिर्फ़ count। computed दूसरी values से बनता है।",
  "vue-3":
    "v-if शर्त पर element बनाता है, v-show बस छुपाता है। v-for list दोहराता है और :key से हर चीज़ पहचानी जाती है। एक ही element पर v-if और v-for साथ मत लगाइए, पहले computed में छाँट लीजिए।",
  "vue-4":
    "v-model input और state को दोनों ओर से जोड़ देता है: लिखा तो state बदली, state बदली तो input बदला। @submit.prevent page को दोबारा खुलने से रोकता है। जाँच की ग़लती input के पास दिखाइए।",
  "vue-5":
    "onMounted page आने के बाद चलता है; data यहीं मँगाइए। watch किसी value के बदलने पर काम करता है, जैसे id बदली तो नया data। loading, error और data, तीनों के लिए अलग ref रखिए।",
  "vue-6":
    "Vue Router में हर path का एक component होता है और <RouterView> में वही दिखता है। useRoute().params से :id पढ़िए। id बदलने पर component वही रहता है, इसलिए उस पर watch लगाना याद रखिए।",
  "vue-7":
    "जब कई components को एक ही data चाहिए, जैसे login हुआ user, तो Pinia store लीजिए। उसमें state, getters और actions होते हैं। हर छोटी चीज़ store में मत डालिए, जो एक जगह चाहिए वह वहीं रहे।",
  "vue-8":
    "Vue ख़ुद जानता है कि किसके बदलने से क्या बदलेगा, इसलिए अक्सर तेज़ होता है। computed का नतीजा याद रहता है, method हर बार चलता है। बड़ी list में सिर्फ़ दिखती हुई चीज़ें बनाइए और भारी page को defineAsyncComponent से बाद में लाइए।",
  "vue-9":
    "पूरे project में पहले store और routes तय कीजिए, फिर components। साझा तर्क को composable में रखिए, जैसे useCart()। आख़िर में ख़ाली, loading और error वाली हालतें और phone की चौड़ाई देखिए।",

  "mongo-1":
    "MongoDB में data document में रहता है, जो JSON object जैसा है, और documents का समूह collection है। एक document में list और object भी हो सकते हैं। ढाँचा ढीला है, पर नियम फिर भी तय कीजिए, नहीं तो data बिखर जाएगा।",
  "mongo-2":
    "find() शर्त से documents ढूँढता है: { marks: { $gt: 60 } } यानी 60 से ज़्यादा। दूसरा हिस्सा बताता है कि कौन से fields चाहिए। sort, skip और limit से क्रम और page बनते हैं।",
  "mongo-3":
    "updateOne में $set लगाइए, तभी सिर्फ़ वही field बदलेगा। $inc बढ़ाता है और $push list में जोड़ता है। deleteMany({}) ख़ाली शर्त से सब कुछ मिटा देता है, इसलिए पहले वही शर्त find में चलाकर देखिए।",
  "mongo-4":
    "जो data साथ पढ़ा जाता है उसे अंदर ही रखिए (embed), जैसे order में उसके items। जो बहुत बढ़ता है या कई जगह साझा है, उसका id रखिए (reference) और $lookup से जोड़िए।",
  "mongo-5":
    "Index किताब के पीछे की सूची है: पूरी किताब पलटे बिना पन्ना मिल जाता है। कई fields वाले index में क्रम मायने रखता है: पहले बराबरी, फिर sort, फिर range। explain() से देखिए कि IXSCAN हुआ या COLLSCAN।",
  "mongo-6":
    "एक document पर बदलाव अपने आप पूरा या बिलकुल नहीं होता है। कई documents को साथ बदलना हो, जैसे एक खाते से दूसरे में पैसे, तो session में transaction चाहिए। अच्छे design में इसकी ज़रूरत कम पड़ती है।",
  "mongo-7":
    "यहाँ design सवाल से शुरू होता है: app सबसे ज़्यादा क्या पढ़ेगी? उसी हिसाब से document बनाइए। एक document 16 MB से बड़ा नहीं हो सकता, इसलिए बिना सीमा बढ़ने वाली list अंदर मत रखिए।",
  "mongo-8":
    "Backup तब तक backup नहीं जब तक उसे वापस लाकर देखा न हो। mongodump copy लेता है, mongorestore वापस डालता है। Database को password और IP की सीमा के साथ रखिए, internet पर खुला कभी नहीं।",
  "mongo-9":
    "Replica set में वही data कई machines पर रहता है: एक गिरी तो दूसरी सँभाल लेती है। Sharding data को बाँट देता है जब वह एक machine में न समाए। Shard key सोचकर चुनिए, वही तय करती है कि बोझ बराबर बँटेगा या नहीं।",
};

/** The same nine ideas in every backend; {…} is what that framework calls it. */
const SERVER = [
  "Server एक program है जो बैठा इंतज़ार करता है: कोई माँग (request) आई, उसने जवाब (response) दिया, जैसे canteen का counter। {X} में {route} से तय होता है कि किस रास्ते पर कौन सा code चले। जवाब के साथ सही status भी जाता है, जैसे 200 ठीक, 404 नहीं मिला।",
  "Input तीन जगह से आता है: path (/users/5), query (?page=2) और body (JSON)। {X} में जाँच के लिए {valid} काम आता है। नियम: बाहर से आई किसी चीज़ पर भरोसा मत कीजिए, हर value की जाँच server पर हो।",
  "ग़लती होगी ही, सवाल यह है कि जवाब कैसा हो। 4xx का मतलब माँगने वाले की ग़लती, 5xx का मतलब हमारी। {X} में सब errors एक ही जगह सँभालिए ({error}); user को साफ़ बात बताइए और अंदर का ब्यौरा सिर्फ़ log में रखिए।",
  "Server बंद होने पर भी data रहे, इसलिए database चाहिए। {X} में इसके लिए {db} आता है। SQL में user की value कभी सीधे मत जोड़िए, हमेशा parameter से दीजिए, नहीं तो SQL injection हो जाएगा। Connections का pool रखिए, हर बार नया मत खोलिए।",
  "Authentication बताता है आप कौन हैं, authorization बताता है आप क्या कर सकते हैं। Password को कभी वैसे ही मत रखिए, bcrypt या Argon2 से hash करके रखिए। {X} में जाँच {auth} में होती है, और हर रास्ते पर देखिए कि यह चीज़ इसी user की है या नहीं।",
  "API का test असली माँग भेजकर जवाब देखता है: status, body और database में क्या बदला। {X} में {test} से यह बिना server चलाए हो जाता है। सही मामले के साथ ग़लत input, बिना login और न मिली चीज़ भी जाँचिए।",
  "Security कई छोटी आदतों से बनती है: HTTPS, सही CORS, माँगों की गिनती पर सीमा, और secrets environment variables में। {X} में भी सबसे आम ग़लती यही है कि दूसरे user का id डालने पर उसका data मिल जाता है। हर माँग पर मालिक की जाँच कीजिए।",
  "पहले नापिए कि देर कहाँ लग रही है; अक्सर database की query में लगती है। एक-एक करके query चलाने (N+1) की जगह एक साथ मँगाइए, index लगाइए और page में बाँटिए। {X} में बार-बार माँगी चीज़ cache में रखिए, पर तय कीजिए कि वह पुरानी कब मानी जाएगी।",
  "Deploy का मतलब है code को ऐसी machine पर चलाना जो हमेशा चालू हो। {X} की app को Docker image में रखिए, settings environment से लीजिए, और /health रास्ता दीजिए ताकि पता चले वह ज़िंदा है। नया version आने पर पुराने को धीरे से बंद कीजिए ताकि कोई माँग न टूटे।",
];
const SERVERS: Record<string, Record<string, string>> = {
  node: {
    X: "Node.js और Express",
    route: "app.get()",
    valid: "zod जैसी library",
    error: "चार arguments वाला middleware",
    db: "pg या Prisma",
    auth: "middleware",
    test: "supertest",
  },
  spring: {
    X: "Spring Boot",
    route: "@GetMapping",
    valid: "@Valid",
    error: "@RestControllerAdvice",
    db: "Spring Data JPA",
    auth: "Spring Security के filters",
    test: "MockMvc",
  },
  django: {
    X: "Django",
    route: "urls.py",
    valid: "Form या serializer",
    error: "middleware और handler404",
    db: "Django ORM",
    auth: "login_required और permissions",
    test: "TestCase के client",
  },
  fastapi: {
    X: "FastAPI",
    route: "@app.get()",
    valid: "Pydantic model",
    error: "@app.exception_handler",
    db: "SQLAlchemy",
    auth: "Depends()",
    test: "TestClient",
  },
  aspnet: {
    X: "ASP.NET Core",
    route: "MapGet()",
    valid: "Data Annotations",
    error: "exception handler middleware",
    db: "Entity Framework Core",
    auth: "RequireAuthorization()",
    test: "WebApplicationFactory",
  },
  go: {
    X: "Go",
    route: "http.HandleFunc()",
    valid: "अपने लिखे check functions",
    error: "हर error को लौटाकर एक helper में",
    db: "database/sql",
    auth: "middleware function",
    test: "httptest",
  },
};

/** PostgreSQL and MySQL think alike; the three words that differ are filled in. */
const SQL = [
  "Table में data rows और columns में रहता है, जैसे हाज़िरी का register। हर column का type पहले तय होता है, और primary key हर row की पहचान है। {X} में पैसों के लिए {money} लीजिए, float नहीं, क्योंकि float में paise इधर-उधर हो जाते हैं।",
  "SELECT बताता है कौन से columns, FROM कौन सी table, WHERE कौन सी rows। ORDER BY के बिना {X} किसी क्रम का वादा नहीं करता। NULL का मतलब पता नहीं है, इसलिए = NULL नहीं, IS NULL लिखिए।",
  "INSERT जोड़ता है, UPDATE बदलता है, DELETE मिटाता है। WHERE भूल गए तो पूरी table बदल जाएगी, इसलिए पहले वही WHERE एक SELECT में चलाकर देखिए। {X} में पहले से हो तो बदलो वाला काम {upsert} से होता है।",
  "Foreign key एक table को दूसरी से जोड़ती है: order में customer का id। INNER JOIN वही rows देता है जो दोनों ओर मिलें, LEFT JOIN बाईं ओर की सब। कई से कई का रिश्ता हो तो बीच में तीसरी table बनाइए।",
  "Index किताब के पीछे की सूची है: ढूँढना तेज़, पर हर लिखाई थोड़ी महँगी। कई columns वाले index में क्रम मायने रखता है। {X} में EXPLAIN से देखिए कि index काम आया या पूरी table पढ़ी गई।",
  "Transaction कई बदलावों को एक गाँठ में बाँधता है: या तो सब होंगे या कोई नहीं, जैसे पैसे एक खाते से घटें और दूसरे में जुड़ें। BEGIN से शुरू, COMMIT से पक्का, ROLLBACK से वापस। {X} में शुरुआती isolation level {level} है।",
  "अच्छे design में एक बात एक ही जगह लिखी होती है, इसलिए बदलते समय दो जगह अलग नहीं होती। यही normalisation है। NOT NULL, UNIQUE और CHECK लगाकर नियम {X} को ही सौंप दीजिए, ताकि ग़लत data अंदर आ ही न सके।",
  "Backup तभी backup है जब उसे वापस लाकर देखा हो। {X} में {dump} पूरी copy बनाता है; साथ में log रखने से किसी बीच के पल तक लौट सकते हैं। App को ऐसा user दीजिए जिसके पास बस ज़रूरी अधिकार हों।",
  "पहले query और index ठीक कीजिए, फिर बड़ी machine, फिर read replica: लिखना एक पर, पढ़ना कई पर। Replica थोड़ा पीछे रह सकता है, इसलिए अभी-अभी लिखी चीज़ primary से पढ़िए। {X} में बहुत बड़ी table को partition में बाँटते हैं।",
];
const SQLS: Record<string, Record<string, string>> = {
  pg: {
    X: "PostgreSQL",
    money: "numeric",
    upsert: "ON CONFLICT",
    level: "READ COMMITTED",
    dump: "pg_dump",
  },
  mysql: {
    X: "MySQL",
    money: "DECIMAL",
    upsert: "ON DUPLICATE KEY UPDATE",
    level: "REPEATABLE READ",
    dump: "mysqldump",
  },
};

const fill = (texts: string[], words: Record<string, Record<string, string>>) => {
  for (const [prefix, names] of Object.entries(words))
    texts.forEach((text, i) => {
      WEB_HINDI[`${prefix}-${String(i + 1)}`] = text.replace(
        /\{(\w+)\}/g,
        (_, key: string) => names[key] ?? "",
      );
    });
};
fill(SERVER, SERVERS);
fill(SQL, SQLS);
