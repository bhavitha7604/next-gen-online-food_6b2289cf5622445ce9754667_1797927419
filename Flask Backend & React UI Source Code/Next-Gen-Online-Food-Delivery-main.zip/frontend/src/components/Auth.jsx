
import { useState } from 'react'

const API_URL = 'http://localhost:5000/api'

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const endpoint = isLogin ? 'login' : 'register'

      const body = isLogin
        ? { email, password }
        : { name, email, password, role }

      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed')
      }

      if (isLogin) {
        onLogin({
          ...data.user,
          access_token: data.access_token,
        })
      } else {
        setIsLogin(true)
        setError('Registration successful! Please log in.')
        setPassword('')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={handleSubmit}>
        <h1 style={styles.logo}>
          Bite<span style={{ color: '#d28b48' }}>Route</span>
        </h1>

        <h2>{isLogin ? 'Welcome Back!' : 'Create Your Account'}</h2>
        <p style={styles.subtitle}>
          {isLogin ? 'Log in to continue your food journey.' : 'Join BiteRoute today.'}
        </p>

        {!isLogin && (
          <>
            <label>Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
            />

            <label>Account Type</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="customer">Customer</option>
              <option value="restaurant">Restaurant</option>
              <option value="delivery">Delivery Partner</option>
            </select>
          </>
        )}

        <label>Email Address</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
        />

        <label>Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        {error && <p style={styles.error}>{error}</p>}

        <button style={styles.button} disabled={loading}>
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Sign Up'}
        </button>

        <p style={styles.switch}>
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          {' '}
          <span onClick={() => {
            setIsLogin(!isLogin)
            setError('')
          }}>
            {isLogin ? 'Sign Up' : 'Login'}
          </span>
        </p>
      </form>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    background: '#f3f0e7',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '430px',
    padding: '35px',
    borderRadius: '15px',
    background: '#fff',
    boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  logo: {
    color: '#254b38',
    textAlign: 'center',
    marginBottom: '10px',
  },
  subtitle: {
    color: '#777',
    marginBottom: '12px',
    fontSize: '14px',
  },
  label: {
    fontWeight: 'bold',
  },
  error: {
    color: '#b42318',
    fontSize: '13px',
  },
  button: {
    padding: '13px',
    marginTop: '12px',
    border: 'none',
    borderRadius: '7px',
    background: '#28513b',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  switch: {
    textAlign: 'center',
    marginTop: '12px',
    fontSize: '13px',
  },
}

export default Auth
