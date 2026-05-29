import { useState, useEffect, useCallback } from 'react'
import { carData } from './carData'

function shuffle(array) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function getWrongOptions(correct, allData, count = 3) {
  const others = allData.filter((c) => c.brand !== correct.brand)
  const shuffled = shuffle(others)
  return shuffled.slice(0, count).map((c) => c.brand)
}

function buildQuestions(data) {
  const shuffled = shuffle(data)
  return shuffled.map((car) => {
    const wrong = getWrongOptions(car, data)
    const options = shuffle([car.brand, ...wrong])
    return { car, options }
  })
}

function getRating(score, total) {
  const pct = score / total
  if (pct === 1) return { label: 'Petrolhead Legend', emoji: '🏆' }
  if (pct >= 0.75) return { label: 'Petrolhead', emoji: '🔥' }
  if (pct >= 0.5) return { label: 'Enthusiast', emoji: '👍' }
  if (pct >= 0.25) return { label: 'Average Driver', emoji: '🚗' }
  return { label: 'Take the Bus', emoji: '🚌' }
}

function ImageWithFallback({ src, cropPosition, alt }) {
  const [errored, setErrored] = useState(false)

  return (
    <div className="image-wrapper">
      {errored ? (
        <div className="image-fallback">
          <span className="fallback-icon">🚗</span>
          <p>Image unavailable</p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className="car-image"
          style={{ objectPosition: cropPosition }}
          onError={() => setErrored(true)}
        />
      )}
      <div className="vignette" />
    </div>
  )
}

export default function App() {
  const [questions, setQuestions] = useState([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState(0)
  const [phase, setPhase] = useState('start') // 'start' | 'quiz' | 'results'
  const [animating, setAnimating] = useState(false)

  const startGame = useCallback(() => {
    setQuestions(buildQuestions(carData))
    setCurrent(0)
    setSelected(null)
    setScore(0)
    setPhase('quiz')
    setAnimating(false)
  }, [])

  useEffect(() => {
    startGame()
  }, [startGame])

  const q = questions[current]
  const total = questions.length
  const isAnswered = selected !== null
  const isCorrect = isAnswered && selected === q?.car.brand
  const isLast = current === total - 1

  function handleAnswer(option) {
    if (isAnswered) return
    setSelected(option)
    if (option === q.car.brand) {
      setScore((s) => s + 1)
    }
  }

  function handleNext() {
    setAnimating(true)
    setTimeout(() => {
      if (isLast) {
        setPhase('results')
      } else {
        setCurrent((c) => c + 1)
        setSelected(null)
      }
      setAnimating(false)
    }, 300)
  }

  if (phase === 'start' || questions.length === 0) {
    return (
      <div className="screen start-screen">
        <p className="loading">Loading quiz…</p>
      </div>
    )
  }

  if (phase === 'results') {
    const rating = getRating(score, total)
    return (
      <div className="screen results-screen">
        <div className="results-card">
          <div className="results-emoji">{rating.emoji}</div>
          <h1 className="results-title">Quiz Complete!</h1>
          <p className="results-score">
            {score} <span className="score-divider">/</span> {total}
          </p>
          <p className="results-rating">{rating.label}</p>
          <button className="btn-primary" onClick={startGame}>
            Play Again
          </button>
        </div>
      </div>
    )
  }

  const progressPct = ((current) / total) * 100

  return (
    <div className="screen quiz-screen">
      <div className="progress-bar-track">
        <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="quiz-header">
        <span className="question-count">
          Question {current + 1} <span className="of">of</span> {total}
        </span>
        <span className="score-display">
          Score: <strong>{score}</strong> / {current}
        </span>
      </div>

      <div className={`quiz-body${animating ? ' fade-out' : ' fade-in'}`}>
        <div className="image-container">
          <ImageWithFallback
            src={q.car.image}
            cropPosition={q.car.cropPosition}
            alt="Guess this car's tail lights"
          />
          <p className="image-label">Which car has these tail lights?</p>
        </div>

        <div className="options-grid">
          {q.options.map((option) => {
            let cls = 'option-btn'
            if (isAnswered) {
              if (option === q.car.brand) cls += ' correct'
              else if (option === selected) cls += ' wrong'
              else cls += ' dimmed'
            }
            return (
              <button
                key={option}
                className={cls}
                onClick={() => handleAnswer(option)}
                disabled={isAnswered}
              >
                {option}
              </button>
            )
          })}
        </div>

        {isAnswered && (
          <div className={`feedback ${isCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
            <span className="feedback-icon">{isCorrect ? '✓' : '✗'}</span>
            <span className="feedback-text">
              {!isCorrect && (
                <span className="correct-answer">
                  It was <strong>{q.car.brand}</strong>.{' '}
                </span>
              )}
              {q.car.hint}
            </span>
          </div>
        )}

        {isAnswered && (
          <button className="btn-next" onClick={handleNext}>
            {isLast ? 'See Results' : 'Next →'}
          </button>
        )}
      </div>
    </div>
  )
}
