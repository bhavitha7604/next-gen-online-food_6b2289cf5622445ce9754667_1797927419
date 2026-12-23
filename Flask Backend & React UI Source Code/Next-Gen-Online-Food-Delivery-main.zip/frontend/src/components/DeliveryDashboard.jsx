
import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000/api'

function DeliveryDashboard({ currentUser, onLogout }) {
  const [orders, setOrders] = useState([])
  const [availableOrders, setAvailableOrders] = useState([])
  const [status, setStatus] = useState('Loading...')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState('')

  const token = currentUser?.access_token

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  }

  const fetchDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const [
        dashboardResponse,
        ordersResponse,
        statusResponse,
        availableResponse
      ] = await Promise.all([
        fetch(`${API_URL}/delivery/dashboard`, { headers }),
        fetch(`${API_URL}/delivery/orders`, { headers }),
        fetch(`${API_URL}/delivery/status`, { headers }),
        fetch(`${API_URL}/delivery/available-orders`, { headers })
      ])

      const [
        dashboardData,
        ordersData,
        statusData,
        availableData
      ] = await Promise.all([
        dashboardResponse.json(),
        ordersResponse.json(),
        statusResponse.json(),
        availableResponse.json()
      ])

      if (
        !dashboardResponse.ok ||
        !ordersResponse.ok ||
        !statusResponse.ok ||
        !availableResponse.ok
      ) {
        throw new Error(
          dashboardData.message ||
          ordersData.message ||
          statusData.message ||
          availableData.message ||
          'Unable to load dashboard'
        )
      }

      setOrders(ordersData.orders || [])
      setAvailableOrders(availableData.orders || [])
      setStatus(statusData.status || 'Available')

    } catch (err) {
      setError(err.message || 'Unable to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchDashboard()
    }
  }, [token])

  // ACCEPT AN AVAILABLE ORDER
  const acceptOrder = async (orderId) => {
    try {
      setActionLoading(orderId)
      setError('')

      const response = await fetch(
        `${API_URL}/delivery/orders/${encodeURIComponent(orderId)}/accept`,
        {
          method: 'POST',
          headers
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to accept order')
      }

      alert(data.message)
      await fetchDashboard()

    } catch (err) {
      alert(err.message)
      await fetchDashboard()
    } finally {
      setActionLoading('')
    }
  }

  // UPDATE DELIVERY STATUS
  const updateStatus = async (orderId, newStatus) => {
    try {
      setActionLoading(orderId)
      setError('')

      const response = await fetch(
        `${API_URL}/delivery/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ status: newStatus })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update status')
      }

      alert(data.message)
      await fetchDashboard()

    } catch (err) {
      alert(err.message)
      await fetchDashboard()
    } finally {
      setActionLoading('')
    }
  }

  const formatPrice = (amount) => {
    return `₹${Number(amount || 0).toFixed(2)}`
  }

  const renderOrderItems = (order) => {
    if (!Array.isArray(order.items)) return null

    return (
      <div style={styles.items}>
        <strong>Items:</strong>

        {order.items.map((item, index) => (
          <p key={item.item_id || index}>
            {item.name} × {item.quantity}
          </p>
        ))}
      </div>
    )
  }

  const renderOrderDetails = (order) => (
    <>
      <p>
        <strong>Restaurant:</strong>{' '}
        {order.restaurant_name || order.restaurant_id}
      </p>

      <p>
        <strong>Order ID:</strong> {order.order_id}
      </p>

      {renderOrderItems(order)}

      <p>
        <strong>Order Total:</strong>{' '}
        {formatPrice(order.total_amount)}
      </p>
    </>
  )

  const renderAssignedOrder = (order) => {
    const deliveryStatus = order.delivery_status || 'Assigned'

    return (
      <div key={order.order_id} style={styles.orderCard}>
        {renderOrderDetails(order)}

        <div style={styles.statusLabel}>
          Delivery Status: {deliveryStatus}
        </div>

        {deliveryStatus === 'Assigned' && (
          <button
            style={styles.primaryButton}
            disabled={actionLoading === order.order_id}
            onClick={() => updateStatus(order.order_id, 'Picked Up')}
          >
            {actionLoading === order.order_id
              ? 'Updating...'
              : 'Mark as Picked Up'}
          </button>
        )}

        {deliveryStatus === 'Picked Up' && (
          <button
            style={styles.deliveredButton}
            disabled={actionLoading === order.order_id}
            onClick={() => updateStatus(order.order_id, 'Delivered')}
          >
            {actionLoading === order.order_id
              ? 'Updating...'
              : 'Mark as Delivered'}
          </button>
        )}

        {deliveryStatus === 'Delivered' && (
          <p style={styles.successText}>
            Order successfully delivered!
          </p>
        )}
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.logo}>BiteRoute</h1>
          <p style={styles.tagline}>Delivery Partner Dashboard</p>
        </div>

        <button onClick={onLogout} style={styles.logout}>
          Logout
        </button>
      </header>

      <main style={styles.container}>
        <section style={styles.welcome}>
          <h2>
            Welcome, {currentUser?.name || 'Delivery Partner'}!
          </h2>
          <p>Manage available orders and your deliveries.</p>
        </section>

        <section style={styles.card}>
          <h2>Your Current Status</h2>

          <div style={styles.statusBox}>
            <span style={styles.statusDot}></span>
            <strong>{status}</strong>
          </div>

          <p style={styles.note}>
            Your availability is updated based on your active deliveries.
          </p>
        </section>

        {error && <p style={styles.error}>{error}</p>}

        <section style={styles.card}>
          <div style={styles.ordersHeader}>
            <h2>Available Orders</h2>

            <button
              onClick={fetchDashboard}
              style={styles.refresh}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          <p style={styles.note}>
            Orders accepted by restaurants are displayed here.
          </p>

          {loading ? (
            <p>Loading available orders...</p>
          ) : availableOrders.length === 0 ? (
            <div style={styles.empty}>
              <h3>No Available Orders</h3>
              <p>Restaurant-accepted orders will appear here.</p>
            </div>
          ) : (
            availableOrders.map(order => (
              <div key={order.order_id} style={styles.orderCard}>
                {renderOrderDetails(order)}

                <button
                  style={styles.acceptButton}
                  disabled={actionLoading === order.order_id}
                  onClick={() => acceptOrder(order.order_id)}
                >
                  {actionLoading === order.order_id
                    ? 'Accepting...'
                    : 'Accept Delivery'}
                </button>
              </div>
            ))
          )}
        </section>

        <section style={styles.card}>
          <h2>My Assigned Orders</h2>

          {loading ? (
            <p>Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div style={styles.empty}>
              <h3>No Orders Assigned Yet</h3>
              <p>Accept an available order to begin your delivery.</p>
            </div>
          ) : (
            orders.map(renderAssignedOrder)
          )}
        </section>

        <section style={styles.card}>
          <div style={styles.ordersHeader}>
            <h2>Delivery History</h2>
            <button onClick={fetchDashboard} style={styles.refresh}>
              Refresh
            </button>
          </div>

          {orders.filter(
            order => order.delivery_status === 'Delivered'
          ).length === 0 ? (
            <p style={styles.note}>No completed deliveries yet.</p>
          ) : (
            orders
              .filter(order => order.delivery_status === 'Delivered')
              .map(order => (
                <div key={order.order_id} style={styles.orderCard}>
                  <strong>Order #{order.order_id}</strong>
                  <p>{order.restaurant_name}</p>
                  <p style={styles.successText}>Delivered</p>
                </div>
              ))
          )}
        </section>
      </main>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f7fb',
    fontFamily: 'Arial, sans-serif',
    color: '#243047'
  },
  header: {
    background: '#fff',
    padding: '18px 6%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
  },
  logo: {
    margin: 0,
    color: '#e85d35',
    fontSize: '28px'
  },
  tagline: {
    margin: '4px 0 0',
    color: '#718096',
    fontSize: '13px'
  },
  logout: {
    background: '#243047',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  container: {
    maxWidth: '1000px',
    margin: '30px auto',
    padding: '0 20px'
  },
  welcome: {
    marginBottom: '25px'
  },
  card: {
    background: '#fff',
    padding: '25px',
    borderRadius: '12px',
    marginBottom: '25px',
    boxShadow: '0 3px 15px rgba(0,0,0,0.05)'
  },
  statusBox: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 18px',
    background: '#e8f7ee',
    color: '#16834a',
    borderRadius: '8px',
    marginTop: '10px'
  },
  statusDot: {
    width: '10px',
    height: '10px',
    background: '#16834a',
    borderRadius: '50%'
  },
  note: {
    color: '#718096',
    fontSize: '13px',
    marginTop: '12px'
  },
  ordersHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px'
  },
  refresh: {
    padding: '8px 15px',
    background: '#edf2f7',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  empty: {
    textAlign: 'center',
    padding: '35px 10px',
    color: '#718096'
  },
  orderCard: {
    padding: '20px',
    border: '1px solid #edf0f4',
    borderRadius: '10px',
    marginTop: '18px',
    overflowWrap: 'anywhere'
  },
  items: {
    margin: '12px 0'
  },
  statusLabel: {
    marginTop: '15px',
    marginBottom: '12px',
    fontWeight: 'bold',
    color: '#2563a6'
  },
  acceptButton: {
    background: '#e85d35',
    color: '#fff',
    border: 'none',
    padding: '11px 20px',
    borderRadius: '7px',
    cursor: 'pointer',
    marginTop: '12px'
  },
  primaryButton: {
    background: '#2563a6',
    color: '#fff',
    border: 'none',
    padding: '11px 20px',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  deliveredButton: {
    background: '#16834a',
    color: '#fff',
    border: 'none',
    padding: '11px 20px',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  successText: {
    color: '#16834a',
    fontWeight: 'bold'
  },
  error: {
    color: '#d62828',
    background: '#fff0f0',
    padding: '12px',
    borderRadius: '7px'
  }
}

export default DeliveryDashboard
