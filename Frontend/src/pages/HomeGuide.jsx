import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUp, Building2, ChevronDown, CircleCheck, Clock3, Coins,
  Languages, LockKeyhole, ShieldCheck, Sparkles, Trophy,
} from 'lucide-react'
import { Brand } from '../components/UI'
import { number } from '../services/format'
import { GuideArt } from '../assets/CityArt'

function HowToPlay({ me }) {
  const entries = [
    ['Find your game', 'Choose a city and check the game name. Each game has its own deadline, permitted numbers and result time.', 'Browse cities', '/?view=cities'],
    ['Make your pick', 'While the game is open, choose a number and enter whole virtual points. Check the date and points before you confirm.', !me ? 'Create an account' : me.role === 'admin' ? 'Manage games' : 'Open city games', !me ? '/register' : me.role === 'admin' ? '/admin/games' : '/cities'],
    ['Check the number', 'Match your pick against the number published for that city, game and date. Correct picks earn credits automatically.', 'See past results', '/?view=history'],
  ]
  return <section className="home-section" id="guide">
    <div className="home-heading"><div><h2>How to play CityPick</h2>
      <p>Follow the results as a guest or sign in to make a prediction.</p></div></div>
    <div className="cp-guide-grid">{entries.map(([title,desc,label,href],i) => <article key={title}>
      <div className="cp-illustration"><GuideArt step={i+1}/></div>
      <div className="cp-guide-copy"><h3>{title}</h3><p>{desc}</p><Link className="text-link" to={href}>{label}<ArrowRight/></Link></div>
    </article>)}</div>
  </section>
}

function PlatformOverview({ data }) {
  const cities = data?.cities?.length || 0
  const games = data?.cities?.flatMap(city => city.games) || []
  const published = games.filter(game => game.state === 'Published').length
  const stats = [
    [Building2, cities, 'Cities in the directory', 'Browse schedules by location'],
    [Clock3, games.length, 'Daily game rounds', 'Times shown in Indian Standard Time'],
    [Trophy, published, 'Rounds published today', 'Numbers appear after admin verification'],
  ]
  return <section className="cp-overview home-section" aria-labelledby="platform-overview">
    <div className="home-heading">
      <div><p className="cp-section-kicker">Today on CityPick</p><h2 id="platform-overview">A complete daily results hub</h2>
        <p>See city schedules, published numbers and credit activity without moving between separate pages.</p></div>
      <span className="cp-status"><i/>Board updated live</span>
    </div>
    <div className="cp-stat-grid">{stats.map(([Icon, value, title, copy]) => <article key={title}>
      <span className="cp-stat-icon"><Icon /></span>
      <div><strong>{value}</strong><h3>{title}</h3><p>{copy}</p></div>
    </article>)}</div>
  </section>
}

function PlatformBenefits() {
  const items = [
    [CircleCheck, 'Clear result records', 'Each number is grouped by city, game and date so older results remain easy to find.'],
    [Clock3, 'One reliable timeline', 'Opening time, prediction deadline, closing time and result time are displayed together.'],
    [LockKeyhole, 'Private account activity', 'Sign in to review predictions and credit history. Public visitors can browse numbers freely.'],
  ]
  return <section className="cp-benefits home-section">
    <div className="cp-benefit-heading">
      <p className="cp-section-kicker">Built for everyday use</p>
      <h2>Fast to check. Simple to understand.</h2>
      <p>The board is designed to keep essential information visible, without hiding schedules or past numbers behind extra steps.</p>
    </div>
    <div className="cp-benefit-grid">{items.map(([Icon,title,copy]) => <article key={title}>
      <span><Icon /></span><h3>{title}</h3><p>{copy}</p>
    </article>)}</div>
  </section>
}

function CityCoverage({ data }) {
  const cities = data?.cities || []
  if (!cities.length) return null
  return <section className="cp-city-coverage home-section">
    <div className="home-heading"><div><p className="cp-section-kicker">City coverage</p><h2>Daily boards across the network</h2>
      <p>Open a city to view its games, timing and recent result history.</p></div>
      <Link className="text-link" to="/?view=cities">Browse all cities <ArrowRight /></Link>
    </div>
    <div className="cp-city-grid">{cities.slice(0, 6).map(city => {
      const games = city.games || []
      const latest = games.find(game => game.last)?.last
      return <Link key={city._id} className="cp-city-card" to={'/?view=history&city=' + city._id}>
        <span className="cp-city-card-top"><span><Building2 />{city.code}</span><ArrowRight /></span>
        <h3>{city.name}</h3>
        <p>{games.length ? `${games.length} daily game${games.length === 1 ? '' : 's'}` : 'Schedule coming soon'}</p>
        <div className="cp-city-card-bottom"><span>{latest ? 'Latest number' : 'Next update'}</span>
          <strong>{latest ? latest.winningNumber : 'Waiting'}</strong></div>
      </Link>
    })}</div>
  </section>
}

function ResponsiblePlay({ me }) {
  return <section className="cp-responsible home-section">
    <div className="cp-responsible-copy">
      <span className="cp-responsible-icon"><ShieldCheck /></span>
      <div><p className="cp-section-kicker">Safe, virtual play</p><h2>Entertainment without real-money risk</h2>
        <p>CityPick is for entertainment. Credits have no cash value and cannot be purchased, withdrawn or exchanged for prizes.</p></div>
    </div>
    <div className="cp-responsible-actions">
      <span><Sparkles />Set a comfortable point limit</span>
      <span><Clock3 />Follow official game deadlines</span>
      <Link className="btn outline-btn" to={!me ? '/register' : '/profile'}>{!me ? 'Create a free account' : 'Review my account'}<ArrowRight /></Link>
    </div>
  </section>
}

function ScorePreview({ data, me }) {
  const [choice,setChoice] = useState('')
  const [value,setValue] = useState('10')
  const games = data?.cities.flatMap(c => c.games.map(g => ({ ...g, city:c.name }))) || []
  const game = games.find(g => g._id === choice) || games[0]
  const points = Number(value)
  const valid = Number.isInteger(points) && points >= 1 && points <= 1000000
  if (!game) return null
  return <section className="cp-score" id="credits">
    <div className="cp-credit-copy">
      <span className="cp-coin"><Coins size={26}/></span>
      <h2>How virtual credits work</h2>
      <p>New players start with <b>{number(data.startingCredits)} credits</b>. The points you choose leave your balance when you submit a prediction.</p>
      <p>A correct pick earns your points multiplied by the game’s scoring rate. If you miss, you earn zero credits.</p>
      <Link className="btn gold" to={!me ? '/register' : me.role === 'admin' ? '/admin/games' : '/profile'}>
        {!me ? 'Get started' : me.role === 'admin' ? 'Manage scoring' : 'View my credits'} <ArrowRight/></Link>
    </div>
    <div className="cp-calc">
      <h3>Try the points calculator</h3>
      <label className="field">City and game
        <select value={game._id} onChange={e => setChoice(e.target.value)}>
          {games.map(g => <option key={g._id} value={g._id}>{g.city} · {g.name} ({g.multiplier}×)</option>)}
        </select>
      </label>
      <div className="cp-points">
        <label className="field">Virtual points<input type="number" min={1} max={1000000} value={value} onChange={e=>setValue(e.target.value)}/></label>
        {[10,25,50,100].map(n => <button key={n} type="button" aria-pressed={points===n} onClick={()=>setValue(String(n))}>{n}</button>)}
      </div>
      <div className="cp-sum" aria-live="polite">{valid ? <>
        <div>Correct pick <strong>+{number(points*game.multiplier)} credits</strong></div>
        <div>Net balance change <b>+{number(points*(game.multiplier-1))} if correct · −{number(points)} if missed</b></div>
      </> : <p role="alert">Enter a whole number from 1 to 10,00,000.</p>}</div>
      <small>This preview leaves your balance unchanged.</small>
    </div>
  </section>
}

const questions = [
  ['Can I see results without an account?', 'Yes. Anyone can check today’s board, city schedules and past results. Sign in to make predictions and track your own credits.',
   'क्या बिना लॉगिन के रिज़ल्ट देख सकते हैं?', 'हाँ। आज के नंबर, शहरों का समय और पुराने रिज़ल्ट सभी देख सकते हैं। अपना नंबर चुनने और क्रेडिट देखने के लिए लॉगिन करें।'],
  ['When does a game stop accepting picks?', 'You can submit from the opening time until just before the prediction deadline. The game can close later than the deadline. All times use Indian Standard Time (IST).',
   'नंबर कब तक चुन सकते हैं?', 'गेम खुलने से लेकर उसकी डेडलाइन से ठीक पहले तक नंबर सबमिट कर सकते हैं। गेम बंद होने का समय डेडलाइन से अलग हो सकता है। सभी समय भारतीय मानक समय (IST) में हैं।'],
  ['Why does the board still say “Waiting”?', 'The listed time is the scheduled announcement. The number appears when the administrator publishes it. The board updates automatically, and the refresh button checks again immediately.',
   'समय निकलने के बाद भी “Waiting” क्यों दिखता है?', 'बोर्ड पर रिज़ल्ट का तय समय दिखता है। एडमिन के नंबर प्रकाशित करते ही बोर्ड अपने आप अपडेट होता है। आप रिफ्रेश बटन से भी दोबारा देख सकते हैं।'],
  ['How do I find a result for a specific date?', 'Open Result history, choose the city, then the game, and select the date of the round. If the number was published later, the publication time will be shown separately.',
   'किसी तारीख का पुराना नंबर कैसे देखें?', 'Result history में शहर और गेम चुनें। फिर गेम की तारीख चुनें। नंबर बाद में प्रकाशित हुआ हो तो उसका समय अलग दिखेगा।'],
  ['Can I make more than one prediction?', 'Yes. Each confirmed pick uses its own points and appears separately in My predictions. You need enough credits for every pick.',
   'क्या एक से ज़्यादा नंबर चुन सकते हैं?', 'हाँ। हर बार कन्फर्म करने पर अलग से पॉइंट कटेंगे। सभी एंट्री My predictions में दिखेंगी। हर एंट्री के लिए पर्याप्त क्रेडिट होने चाहिए।'],
  ['Which multiplier applies if the scoring rate changes?', 'Each prediction keeps the multiplier that was in effect when you confirmed it. The calculator shows the rate for a new pick.',
   'गेम का मल्टीप्लायर बदलने पर क्या होगा?', 'आपके नंबर पर वही मल्टीप्लायर लागू होगा जो सबमिट करते समय था। कैलकुलेटर में नई एंट्री की दर दिखती है।'],
  ['Where can I check my credit balance?', 'After signing in, open My profile and scroll to Credit history. You can see your welcome credits, each prediction, rewards and the balance after every change.',
   'क्रेडिट का हिसाब कहाँ मिलेगा?', 'लॉगिन करके My profile के Credit history में जाएँ। वहाँ शुरुआती क्रेडिट, हर एंट्री, मिले हुए पॉइंट और बचा हुआ बैलेंस दिखता है।'],
  ['Can I buy or withdraw credits?', 'CityPick uses virtual points for entertainment. Credits have no cash value. You cannot deposit money, buy credits, withdraw funds or exchange points for prizes.',
   'क्या क्रेडिट खरीद सकते हैं या पैसे निकाल सकते हैं?', 'CityPick में सिर्फ़ मनोरंजन के लिए वर्चुअल पॉइंट इस्तेमाल होते हैं। इनमें पैसे जमा करने, क्रेडिट खरीदने, पैसे निकालने या पॉइंट के बदले इनाम लेने की सुविधा नहीं है।'],
]
function Questions() {
  const [hindi, setHindi] = useState(false)
  const index = hindi ? 2 : 0
  return <section id="faq" className="cp-faq home-section" lang={hindi ? 'hi':'en'}>
    <div>
      <h2>{hindi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}</h2>
      <p>{hindi ? 'गेम के समय, रिज़ल्ट और वर्चुअल पॉइंट की जानकारी।' : 'Find answers about game times, results and virtual credits.'}</p>
      <button className="btn outline-btn" onClick={()=>setHindi(!hindi)}><Languages/>{hindi ? 'Read in English' : 'हिन्दी में पढ़ें'}</button>
    </div>
    <div className="cp-answers">{questions.map(q => <details key={q[0]} name="citypick-faq">
      <summary>{q[index]}<ChevronDown size={19}/></summary><p>{q[index+1]}</p>
    </details>)}</div>
  </section>
}

export function HomeGuide({ data, me }) {
  return <>
    <PlatformOverview data={data}/>
    <HowToPlay me={me}/>
    <PlatformBenefits/>
    <CityCoverage data={data}/>
    <ScorePreview data={data} me={me}/>
    <ResponsiblePlay me={me}/>
    <Questions/>
  </>
}

export function SiteFooter({ me, data }) {
  const admin = me?.role === 'admin'
  return <footer className="cp-footer">
    <div className="site-wrap">
      <div className="cp-footer-columns">
        <div><Link to="/" aria-label="CityPick home"><Brand/></Link>
          <p>Daily city games, live numbers and result history in one place. All game times follow Indian Standard Time.</p>
        </div>
        <div><h3>Explore</h3><Link to="/">Live results</Link><Link to="/?view=cities">All cities</Link><Link to="/?view=history">Result history</Link></div>
        <div><h3>Player guide</h3><Link to="/#guide">How to play</Link>
          {data?.cities.some(c=>c.games.length>0) && <Link to="/#credits">Virtual credits</Link>}
          <Link to="/#faq">FAQs · हिन्दी</Link></div>
        <div><h3>Account</h3>{me ? <>
          <Link to={admin ? '/admin/dashboard' : '/dashboard'}>Dashboard</Link>
          <Link to={admin ? '/admin/games' : '/predictions'}>{admin ? 'Manage games' : 'My predictions'}</Link>
          <Link to={admin ? '/admin/settings' : '/profile'}>{admin ? 'Settings' : 'My profile'}</Link>
        </> : <><Link to="/login">Log in</Link><Link to="/register">Sign up</Link><Link to="/admin/login">Admin login</Link></>}</div>
      </div>
      <div className="cp-footer-bar">
        <span>© {data?.date?.slice(0,4)} CityPick</span>
        <span className="row"><ShieldCheck size={16}/> Virtual credits only · No cash value</span>
        <a className="row" href="#top">Back to top <ArrowUp size={15}/></a>
      </div>
    </div>
  </footer>
}
