// An original, layered city illustration. All positions are deterministic.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
function Blocks({ offset, color, base, height, size }) {
  return repeat(Math.ceil(810 / size), i => {
    const h = height * (0.3 + (i * 43 + offset) % 71 / 100)
    const x = i * size - 6
    return <g key={i} transform={'translate(' + x + ' ' + (base - h) + ')'}>
      <path fill={color} d={'M0 0h' + size + 'v220H0Z'} />
      <rect fill={color} x={size * 0.2} width={size * 0.6} y={-6} height={6} />
      <rect fill="url(#lights)" width={size - 4} height={h - 4} x="2" y="4" opacity={i % 3 ? '.8' : '.3'} />
    </g>
  })
}
function Ball({ x, y, size, color, value, tilt, ink }) {
  return <g transform={'translate(' + x + ' ' + y + ') rotate(' + tilt + ') scale(' + size / 100 + ')'}>
    <circle r="51" fill={'url(#' + color + ')'} stroke="#ffffff50" />
    <ellipse cy="-30" rx="29" ry="14" fill="url(#glint)" />
    <circle r="33" fill="#ffffff1a" stroke={ink} strokeWidth="1.4" strokeOpacity=".34" />
    <text textAnchor="middle" y="13" fill={ink} fontSize="36" fontWeight="800" letterSpacing="-2">{value}</text>
  </g>
}
export default function Skyline({ landscape = false }) {
  return <svg className="skyline" viewBox={landscape ? '0 118 800 372' : '0 0 800 490'} aria-hidden="true">
    <defs>
      <linearGradient id="glint" x2="0" y2="1"><stop stopColor="white" stopOpacity=".66"/><stop offset="1" stopColor="white" stopOpacity="0"/></linearGradient>
      <linearGradient id="haze" x2="0" y2="1"><stop stopColor="#4872b6" stopOpacity="0"/><stop offset=".65" stopColor="#648bc4" stopOpacity=".78"/><stop offset="1" stopColor="#e1b378"/></linearGradient>
      <linearGradient id="sun" x2="0" y2="1"><stop stopColor="#fff0ad"/><stop offset="1" stopColor="#ffb04d"/></linearGradient>
      <linearGradient id="gate"><stop stopColor="#15335a"/><stop offset=".56" stopColor="#284772"/><stop offset="1" stopColor="#986957"/></linearGradient>
      <linearGradient id="water" x2="0" y2="1"><stop stopColor="#225187"/><stop offset="1" stopColor="#0b1b38"/></linearGradient>
      {[['gold','#fffbdc','#ffd265','#c36d13','#ffd276'], ['pearl','#fff','#e4efff','#7d9dcc','#deefff'], ['blue','#9fceff','#3465ab','#081732','#567eb7']].map(([id,a,b,c,d]) =>
        <radialGradient id={id} key={id} cx=".32" cy=".22" r=".81"><stop stopColor={a}/><stop offset=".42" stopColor={b}/><stop offset=".87" stopColor={c}/><stop offset="1" stopColor={d}/></radialGradient>)}
      <pattern id="lights" width="25" height="32" patternUnits="userSpaceOnUse">
        <path stroke="#ffcf82" strokeWidth="3" d="M3 2v4m9 5v4m8 5v4M3 25v4"/>
        <path stroke="#85aad6" strokeWidth="3" d="M11 2v4M3 11v4m17-4v4m-9 5v4m0 2v3"/>
      </pattern>
      <g id="pavilion">
        <path d="M-22 0H22L17-6V-25L21-28H14Q18-40 0-50Q-18-40-14-28H-21L-17-25V-6Z" fill="#112b50"/>
        <path stroke="#ffc675" d="M0-57v9M-20-28H20M-21-2H21" />
        {[-10,0,10].map(x => <path key={x} fill="#e8a55d" transform={'translate('+x+' 0)'} d="M-3-8v-10q3-8 6 0v10Z"/>)}
      </g>
      <g id="spire">
        <path fill="#102747" d="M-10 0L-5-119H5L10 0Z"/><path d="M0-145V-15M-8-97H8M-9-71H9M-10-42H10" stroke="#f6b759" strokeWidth="2" />
        <use href="#pavilion" transform="translate(0 -112) scale(.45)"/>
      </g>
    </defs>
    <path fill="url(#haze)" d="M0 54H800V410H0Z"/>
    {repeat(51, i => <circle key={i} cx={(i*137+32)%800} cy={(i*71+6)%284} r={i%4 === 0 ? 1.6 : .9} fill="#ffecb9" opacity=".75"/>)}
    <circle cx="484" cy="315" r="109" fill="url(#sun)"/>
    {[125,142,163].map(r => <circle key={r} cx="484" cy="315" r={r} fill="none" stroke="#ffd786" opacity=".23"/>)}
    <g stroke="#ffe4a2" strokeWidth="1.4" fill="none">
      <path d="M-20 265Q298-78 840 139" opacity=".44" strokeDasharray="5 8"/>
      <path d="M-40 104Q336 343 837 10" opacity=".32"/>
      <path d="M-20 286Q436 124 827 239" opacity=".36"/>
    </g>
    {[[87,133],[256,59],[448,137],[708,53],[595,169],[126,234],[526,41]].map(([x,y]) =>
      <path key={x} fill="#ffdb82" transform={'translate('+x+' '+y+')'} d="M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9"/>)}
    {landscape ? <g stroke="#193760" fill="none" strokeWidth="3" strokeLinecap="round">
      {[[261,206],[300,172],[347,200],[586,187],[633,159]].map(([x,y]) =>
        <path key={x} transform={'translate('+x+' '+y+')'} d="M-10-4Q-4-4 0 2Q3-5 11-6"/>)}
    </g> : <>
      <Ball x={184} y={124} size={82} tilt={-18} value="24" color="pearl" ink="#122848"/>
      <Ball x={376} y={89} size={123} tilt={9} value="07" color="gold" ink="#192a48"/>
      <Ball x={615} y={102} size={75} tilt={15} value="53" color="blue" ink="#fff9ed"/>
    </>}
    <Blocks offset={23} base={370} height={127} size={22} color="#456598"/>
    <path fill="#203f6c" d="M0 395V218L54 198V395H77V262H85V247H112V262H121V395H663V232H713V395H745V181H755V156H758V181H770V195H800V445H0Z" />
    <path fill="url(#lights)" d="M2 392V222L51 206V394H80V268H115V393H666V237H710V395H749V197H800V403H0Z"/>
    <Blocks offset={10} base={400} height={93} size={32} color="#19345c"/>
    <g transform="translate(192 399)">
      <use href="#spire" x="-66"/><use href="#spire" x="66"/>
      <path fill="#152e50" d="M-50 0V-72H-30Q-60-110 0-142Q60-110 30-72H50V0Z"/>
      <path d="M0-159V-138M-43-73H43M-48-65H48M-28-74Q-49-106 0-142" stroke="#e8aa61" strokeWidth="2" fill="none"/>
      <use href="#pavilion" transform="translate(-40 -68) scale(.65)"/><use href="#pavilion" transform="translate(40 -68) scale(.65)"/>
      {[-34,-17,0,17,34].map(x => <path key={x} transform={'translate('+x+' 0)'} d="M-5-18v-26q5-15 10 0v26Z" fill="#ffbf72"/>)}
    </g>
    <g transform="translate(425 406)">
      <path fill="url(#gate)" fillRule="evenodd" d="M-79 0V-22H-71V-119H-84V-132H-66V-160H-37V-169H37V-160H66V-132H84V-119H71V-22H79V0ZM-33 0V-68A33 33 0 0 1 33-68V0Z" />
      <path d="M-55-118v94M55-118v94M-49-118v94M49-118v94" stroke="#0f294a" strokeWidth="4" opacity=".7"/>
      <path d="M-83-130H82M-71-118H71M-64-155H64M-37-165H37M-36-19V-68A36 36 0 0 1 36-68V-19M-80-20H-33M33-20H80" stroke="#ffca6e" strokeWidth="2.4" fill="none"/>
      <text textAnchor="middle" y="-138" fontWeight="800" letterSpacing="4" fontSize="11" fill="#ffdf95">INDIA</text>
    </g>
    <g transform="translate(607 401)">
      <path fill="#102743" d="M-66 0V-80H66V0Z"/><use href="#pavilion" x="-49" y="-78"/><use href="#pavilion" x="49" y="-78"/>
      <use href="#pavilion" transform="translate(0 -76) scale(1.6)" />
      <path d="M-66-75H66M-66-42H66" stroke="#ffce79" strokeWidth="2"/>
      {repeat(8, i => <path key={i} transform={'translate('+(i*16-56)+' 0)'} d="M-4-48v-14q4-10 8 0v14ZM-4-14v-14q4-10 8 0v14Z" fill="#ffd47e"/>)}
    </g>
    <path d="M0 384Q88 376 139 400H335V391H509V400H688Q764 371 800 387V490H0Z" fill="#091a37"/>
    <path d="M0 414H800V490H0Z" fill="url(#water)"/>
    {repeat(160,i => <rect key={i} x={(i*197)%800} y={414+(i*23)%76} width={6+i%41} height="1.6" rx="1" fill={i%4 ? '#719bcb' : '#ffcb6f'} opacity={.12+i%5*.07}/>)}
    {repeat(19,i => <rect key={i} x={358+(i*23)%100} y={415+i*3.7} width={17+i%7*7} height="2" rx="1" fill="#ffd07b" opacity={.88-i*.042}/>)}
    <path d="M0 440Q132 441 234 490H0ZM800 420Q665 438 595 490H800Z" fill="#0a1a33"/>
  </svg>
}
