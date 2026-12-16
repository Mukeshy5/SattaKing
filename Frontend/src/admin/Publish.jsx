import { useState } from 'react'
import { Check, ShieldCheck } from 'lucide-react'
import { Field, Modal, Submit } from '../components/UI'
import { day, pick, values } from '../services/format'
import { useAction, useSession } from '../hooks/data'

export default function Publish({ cities, games, close }) {
  const { me } = useSession()
  const [cityId, setCity] = useState('')
  const [gameId, setGame] = useState('')
  const [review, setReview] = useState(null)
  const { run, busy } = useAction()
  const city = cities.find(c => c._id === cityId)
  const options = games.filter(g => g.cityId === cityId)
  const game = options.find(g => g._id === gameId)
  function check(e) {
    e.preventDefault()
    const {date, winningNumber} = values(e.currentTarget)
    setReview({ cityId, gameId, date, winningNumber: Number(winningNumber) })
  }
  return <Modal title={review ? 'Review result' : 'Publish a result'} close={close}>
    <form className="stack" hidden={!!review} onSubmit={check}>
      <Field label="City"><select required value={cityId} onChange={e => { setCity(e.target.value); setGame('') }}>
        <option value="">Select a city</option>{cities.map(c => <option key={c._id} value={c._id}>{c.name} ({c.code})</option>)}</select></Field>
      <Field label="Game"><select required disabled={!city} value={gameId} onChange={e => setGame(e.target.value)}>
        <option value="">{city && !options.length ? 'No games configured' : 'Select a game'}</option>
        {options.map(g => <option key={g._id} value={g._id}>{g.name} · {g.resultTime} IST</option>)}</select></Field>
      <Field type="date" name="date" label="Game date" min={game?.createdDate} max={me.date} disabled={!game}/>
      <Field type="number" key={gameId} name="winningNumber" label="Winning number" disabled={!game}
        min={game?.minNumber} max={game?.maxNumber} placeholder={game ? game.minNumber + ' to ' + game.maxNumber : ''}/>
      <Submit disabled={!game}>Review result</Submit>
    </form>
    {review && <div className="stack">
      <div className="review"><span className="ball">{pick(review.winningNumber)}</span>
        <div><h3>{city?.name} · {game?.name}</h3><p>{day(review.date)} · {city?.code}</p></div></div>
      <p className="hint"><ShieldCheck size={18}/> Publishing is permanent. Only predictions for this city, game and date will be evaluated.</p>
      <div className="actions"><button className="btn outline-btn" onClick={() => setReview(null)}>Go back</button>
        <button disabled={busy || !game} className="btn gold" onClick={() => run('/admin/results', 'POST', review, 'Result published', close)}><Check/>{busy ? 'Publishing…' : 'Publish result'}</button></div>
    </div>}
  </Modal>
}
