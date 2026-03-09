import { useEffect, useState } from 'react'
import API from './api/axios'

function App() {
  const [message, setMessage] = useState('Connecting...')

  useEffect(() => {
    API.get('/')
      .then((res) => setMessage(res.data.message))
      .catch(() => setMessage('❌ Cannot connect to backend'))
  }, [])

  return (
    <div style={{ padding: '40px', fontFamily: 'Arial' }}>
      <h1>FitAI Fashion Store</h1>
      <p>Backend says: <strong>{message}</strong></p>
    </div>
  )
}

export default App