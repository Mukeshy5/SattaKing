import { useId } from 'react'

const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i))

function Gate() {
  return <g transform="translate(208 180)">
    <path fill="#aa5442" fillRule="evenodd" d="M-68 0V-12H-61V-108H-71V-119H-55V-139H-32V-146H32V-139H55V-119H71V-108H61V-12H68V0ZM-26 0V-62a26 26 0 0 1 52 0V0Z"/>
    <path fill="#e88951" fillRule="evenodd" d="M-55-12V-108H44V-12H26V-62a26 26 0 0 0-52 0V-12ZM-55-139H45V-119H-55Z"/>
    <path stroke="#ffe39c" strokeWidth="3" fill="none" d="M-67-12H-26M26-12H68M-31-12V-62a31 31 0 0 1 62 0V-12M-70-118H70M-55-138H45M-60-107H58"/>
    <path stroke="#8b4446" strokeWidth="4" fill="none" d="M-49-98V-20M-41-98V-20M41-98V-20M49-98V-20"/>
    <path fill="#803d41" d="M-80-3H80V3H-80ZM-66-106H66V-101H-66Z"/>
    <text x="-4" y="-124" textAnchor="middle" fill="#8d3c37" fontSize="10" letterSpacing="2" fontWeight="800">INDIA</text>
  </g>
}

function Riverfront() {
  return <>
    {[[122,82],[205,119],[266,157],[320,97]].map(([x,h]) =>
      <g key={x} transform={'translate(' + x + ' 177) scale(' + h/130 + ')'}>
        <path fill="#623b75" d="M-28 0v-56h8l12-53h16l12 53h8V0Z"/>
        <path fill="#b55a84" d="M-23-57L-9-109H-1L-4-57ZM-27-50H0V0H-27Z"/>
        <path fill="none" stroke="#f7bc84" strokeWidth="2" d="M-29-54H29M-14-104H14M-10-111H10M0-111V-136"/>
        <path fill="#f28e5b" d="M0-136l21 5-21 4Z"/>
        {[-16,0,16].map(i => <path key={i} transform={'translate('+i+' 0)'} fill="#ffdb96" d="M-4-24V-37Q0-45 4-37V-24Z"/>)}
      </g>)}
    <path stroke="#573767" strokeWidth="4" d="M104 160H343M95 166H343M85 172H343M75 178H343" />
  </>
}

function Buildings({ distant = false }) {
  return repeat(14, i => {
    const height = (distant ? 24 : 42) + (i*43) % (distant ? 52 : 91)
    return <g key={i} transform={'translate('+(i*25)+' '+(182-height)+')'}>
      <path fill="currentColor" d={'M0 0h6v-5h13v5h7v'+height+'H0Z'}/>
      {repeat(Math.floor(height/12), j => <path key={j} stroke="#ffd590" strokeWidth="4" opacity={j%3 ? '.82' : '.4'}
        d={'M6 '+(5+j*12)+'h3m6 0h3'}/>)}
    </g>
  })
}

export function CityArt({ city }) {
  const sky = useId()
  const delhi = /delhi|दिल्ली/i.test(city)
  const river = /vanarasi|varanasi|banaras|kashi|वाराणसी|बनारस/i.test(city)
  const [top, bottom, far, near] = delhi ? ['#ffbe83','#ffecbc','#d17858','#753b43'] :
    river ? ['#baa1ee','#ffbd9c','#a46f9f','#3b3064'] : ['#76bbda','#ffebc1','#4a879d','#164763']
  return <svg viewBox="0 0 340 215" aria-hidden="true" className="city-art">
    <defs><linearGradient id={sky} x2="0" y2="1"><stop stopColor={top}/><stop offset=".76" stopColor={bottom}/></linearGradient></defs>
    <path fill={'url(#'+sky+')'} d="M0 0H340V215H0Z"/>
    <circle cx={delhi ? 134 : 165} cy="102" r="56" fill="#fff5ca"/>
    <g fill="none" stroke="#fff1d5" opacity=".65" strokeLinecap="round" strokeWidth="4">
      <path d="M6 50H99M39 41H77M241 85H340M284 76H330M60 104H126"/>
    </g>
    <g fill="none" stroke={near} strokeWidth="2" strokeLinecap="round">
      {[[116,32],[144,20],[291,52]].map(([x,y]) => <path key={x} transform={'translate('+x+' '+y+')'} d="M-8-3Q0-3 1 3Q4-3 10-4"/>)}
    </g>
    <g color={far} opacity=".64"><Buildings distant/></g>
    {delhi ? <Gate/> : river ? <Riverfront/> : <g color={near}><Buildings/></g>}
    <path fill={near} d="M0 156Q70 139 128 179H340V215H0Z"/>
    {delhi ? <>
      {repeat(9, i => <circle key={i} fill={near} cx={275+i*10} cy={173-i*3} r={10+i%4*4}/>)}
      <path fill="#e7865a" d="M194 182H211L313 215H90Z"/><path fill="#fac17c" d="M196 182H207L281 215H131Z"/>
    </> : <>
      <path fill={far} d="M0 183H340V215H0Z"/>
      {repeat(30,i => <path key={i} stroke={i%2 ? '#fff1c6' : near} opacity=".6" strokeWidth="1.5" d={'M'+(i*59%330)+' '+(186+i*13%28)+'h'+(8+i%7*4)}/>)}
      <path fill={near} d="M121 190Q154 198 197 189L186 201H134Z"/>
      <path stroke={near} strokeWidth="2" d="M138 194L112 208M162 194V181"/>
      <circle fill={near} cx="162" cy="181" r="4"/>
    </>}
  </svg>
}

export function GuideArt({ step }) {
  return <svg viewBox="0 0 340 164" className="guide-art" aria-hidden="true">
    <g fill="none" stroke="currentColor" opacity=".2">
      <circle cx="170" cy="83" r="70"/><circle cx="170" cy="83" r="97"/>
      <path strokeDasharray="5 6" d="M4 80Q145 20 336 105M13 121Q205 157 331 45"/>
    </g>
    {[[62,57],[249,124],[278,38],[101,131]].map(([x,y]) =>
      <path key={x} transform={'translate('+x+' '+y+')'} fill="currentColor" opacity=".65" d="M0-8Q0 0 8 0Q0 0 0 8Q0 0-8 0Q0 0 0-8"/>)}
    <ellipse cx="170" cy="137" rx="72" ry="7" fill="currentColor" opacity=".12"/>
    {step === 1 ? <g strokeLinejoin="round">
      <path stroke="#235978" strokeWidth="3" fill="#fff" d="M83 112l44-53 52 12 43-11 35 52-51 17-54-13-43 13Z"/>
      <path fill="#8ad2bc" d="M93 111l35-45 22 47-40 11ZM182 76l38-10 29 44-42 13Z"/>
      <path fill="#d7f0eb" d="M132 66l44 11 25 46-47-10Z"/>
      <path fill="none" stroke="white" strokeWidth="6" d="M108 94L152 103 203 86 236 98M129 119L113 86M198 71L223 118"/>
      <path fill="none" stroke="#235978" strokeWidth="2.5" strokeDasharray="4 4" d="M121 109Q205 126 176 87"/>
      <path fill="#ffc65b" stroke="#173a5f" strokeWidth="3" d="M170 96Q138 64 138 47a32 32 0 1 1 64 0Q202 65 170 96Z"/>
      <circle cx="170" cy="47" r="12" stroke="#173a5f" strokeWidth="3" fill="#fffaef"/>
    </g> : step === 2 ? <g transform="rotate(-9 170 83)">
      <rect x="110" y="22" width="120" height="116" rx="19" fill="#6c64aa" stroke="#2b3365" strokeWidth="3"/>
      <rect x="110" y="15" width="120" height="116" rx="19" fill="#fff" stroke="#2b3365" strokeWidth="3"/>
      {repeat(9,i => <rect key={i} x={124+i%3*32} y={28+Math.floor(i/3)*31} width="27" height="26" rx="7"
        fill={i===4 ? '#ffcc60':'#dbd8fb'} stroke={i===4 ? '#243a64':'none'} strokeWidth="2"/>)}
      <path d="M164 72l4 5 8-10" stroke="#162e55" strokeWidth="3" fill="none"/>
      <path d="M181 87L231 100 214 110 227 130 215 138 202 118 190 134Z" strokeLinejoin="round" fill="#fff" stroke="#2b3365" strokeWidth="3"/>
      <path stroke="#615298" strokeWidth="3" d="M202 69l13-8m-22-3 1-13m14 36 14 2"/>
    </g> : <g stroke="#603d2f" strokeWidth="3" strokeLinejoin="round">
      <path fill="none" strokeWidth="7" d="M137 41H106Q104 80 147 86M203 41H234Q236 80 193 86"/>
      <path fill="#f0a33e" d="M163 91H177V108L194 118H146L163 108Z"/>
      <path fill="#ffc752" d="M128 28H212Q208 98 170 98Q132 98 128 28Z"/>
      <path stroke="none" fill="#ffea9d" d="M134 33H151Q151 78 164 91Q140 85 134 33Z"/>
      <path fill="#fff6d8" d="M170 41l6 12 13 2-10 9 2 13-11-6-11 6 2-13-10-9 13-2Z"/>
      <rect x="123" y="21" width="94" height="10" rx="5" fill="#ffdc7d"/>
      <rect x="137" y="116" width="66" height="19" rx="4" fill="#213955"/>
      <path d="M156 125H184" stroke="#ffdb77" strokeWidth="5"/>
    </g>}
  </svg>
}
