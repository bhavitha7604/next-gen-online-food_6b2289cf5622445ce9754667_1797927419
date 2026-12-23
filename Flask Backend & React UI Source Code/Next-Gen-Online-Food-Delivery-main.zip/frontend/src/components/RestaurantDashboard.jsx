
import { useEffect, useState, useCallback } from 'react'

const API_URL = 'http://localhost:5000/api'

function RestaurantDashboard({ currentUser, onLogout }) {
  const [menu, setMenu] = useState([])
  const [orders, setOrders] = useState([])

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')

  const [loading, setLoading] = useState(false)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [orderMessage, setOrderMessage] = useState('')
  const [updatingOrder, setUpdatingOrder] = useState(null)

  const token = currentUser?.access_token

  // LOAD RESTAURANT MENU
  const fetchMenu = useCallback(async () => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/restaurant/menu`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load menu')
      }

      setMenu(data.menu || [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  // LOAD CUSTOMER ORDERS
  const fetchOrders = useCallback(async () => {
    try {
      setOrdersLoading(true)

      const response = await fetch(`${API_URL}/restaurant/orders`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load orders')
      }

      setOrders(data.orders || [])
      setOrderMessage('')
    } catch (error) {
      setOrderMessage(error.message)
    } finally {
      setOrdersLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token) {
      fetchMenu()
      fetchOrders()
    }
  }, [token, fetchMenu, fetchOrders])

  // ADD MENU ITEM
  const addItem = async (e) => {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/restaurant/menu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, price })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add item')
      }

      setMessage('Menu item added successfully!')
      setName('')
      setPrice('')
      fetchMenu()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // EDIT MENU ITEM
  const editItem = async (item) => {
    const updatedName = window.prompt('Enter food name:', item.name)

    if (updatedName === null) return

    const updatedPrice = window.prompt('Enter food price:', item.price)

    if (updatedPrice === null) return

    if (!updatedName.trim() || !updatedPrice.trim()) {
      setMessage('Food name and price are required.')
      return
    }

    try {
      const response = await fetch(
        `${API_URL}/restaurant/menu/${encodeURIComponent(item.item_id)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: updatedName.trim(),
            price: updatedPrice
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update item')
      }

      setMessage('Menu item updated successfully!')
      fetchMenu()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // DELETE MENU ITEM
  const deleteItem = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${item.name}?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/restaurant/menu/${encodeURIComponent(item.item_id)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete item')
      }

      setMessage('Menu item deleted successfully!')
      fetchMenu()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // ACCEPT OR REJECT CUSTOMER ORDER
  const updateOrderStatus = async (order, status) => {
    const action = status.toLowerCase()

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this order?`
    )

    if (!confirmed) return

    try {
      setUpdatingOrder(order.order_id)
      setOrderMessage('')

      const response = await fetch(
        `${API_URL}/restaurant/orders/${encodeURIComponent(order.order_id)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update order')
      }

      setOrderMessage(`Order ${action}ed successfully!`)
      await fetchOrders()
    } catch (error) {
      setOrderMessage(error.message)
    } finally {
      setUpdatingOrder(null)
    }
  }

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  return (
    <div style={styles.page}>
      {/* HEADER */}
      <header style={styles.header}>
        <h2 style={styles.logo}>BiteRoute</h2>

        <div style={styles.headerRight}>
          <span>Restaurant Dashboard</span>

          <button style={styles.logout} onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main style={styles.container}>
        <h1>Welcome, {currentUser?.name || 'Restaurant'}!</h1>
        <p>Manage your restaurant orders and food menu here.</p>

        {/* CUSTOMER ORDERS */}
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <div>
              <h2>Customer Orders</h2>
              <p style={styles.subtitle}>
                View and manage incoming customer orders.
              </p>
            </div>

            <button
              onClick={fetchOrders}
              style={styles.refresh}
              disabled={ordersLoading}
            >
              {ordersLoading ? 'Loading...' : 'Refresh Orders'}
            </button>
          </div>

          {orderMessage && (
            <p style={styles.message}>{orderMessage}</p>
          )}

          {ordersLoading && orders.length === 0 ? (
            <p>Loading customer orders...</p>
          ) : orders.length === 0 ? (
            <div style={styles.empty}>
              <h3>No orders yet</h3>
              <p>New customer orders will appear here.</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.order_id} style={styles.orderCard}>
                <div style={styles.orderTop}>
                  <div>
                    <h3 style={styles.orderTitle}>
                      Order #{order.order_id.slice(0, 8)}
                    </h3>
                    <p style={styles.orderDate}>
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <span
                    style={{
                      ...styles.status,
                      ...(order.status === 'Accepted'
                        ? styles.accepted
                        : order.status === 'Rejected'
                          ? styles.rejected
                          : styles.pending)
                    }}
                  >
                    {order.status}
                  </span>
                </div>

                <div style={styles.orderDetails}>
                  <p>
                    <strong>Customer:</strong> {order.user_id}
                  </p>

                  <p>
                    <strong>Restaurant:</strong>{' '}
                    {order.restaurant_name}
                  </p>

                  <p>
                    <strong>Order ID:</strong> {order.order_id}
                  </p>
                </div>

                <h4>Ordered Items</h4>

                {(order.items || []).map((item) => (
                  <div
                    key={item.item_id}
                    style={styles.foodRow}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <p style={styles.foodQuantity}>
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <span>
                      ₹{Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}

                <div style={styles.total}>
                  <strong>Total Amount</strong>
                  <strong>
                    ₹{Number(order.total_amount).toFixed(2)}
                  </strong>
                </div>

                {order.status === 'Pending' && (
                  <div style={styles.orderActions}>
                    <button
                      onClick={() =>
                        updateOrderStatus(order, 'Accepted')
                      }
                      disabled={updatingOrder === order.order_id}
                      style={styles.acceptButton}
                    >
                      {updatingOrder === order.order_id
                        ? 'Updating...'
                        : 'Accept Order'}
                    </button>

                    <button
                      onClick={() =>
                        updateOrderStatus(order, 'Rejected')
                      }
                      disabled={updatingOrder === order.order_id}
                      style={styles.rejectButton}
                    >
                      Reject Order
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        {/* SUCCESS OR ERROR MESSAGE */}
        {message && <p style={styles.message}>{message}</p>}

        {/* ADD FOOD ITEM */}
        <section style={styles.card}>
          <h2>Add New Food Item</h2>

          <form onSubmit={addItem} style={styles.form}>
            <input
              type="text"
              placeholder="Food item name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={styles.input}
            />

            <input
              type="number"
              placeholder="Price"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              style={styles.input}
            />

            <button type="submit" style={styles.addButton}>
              Add Food Item
            </button>
          </form>
        </section>

        {/* FOOD MENU */}
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2>Your Food Menu</h2>

            <button onClick={fetchMenu} style={styles.refresh}>
              Refresh Menu
            </button>
          </div>

          {loading ? (
            <p>Loading menu...</p>
          ) : menu.length === 0 ? (
            <p>No food items added yet.</p>
          ) : (
            menu.map((item) => (
              <div key={item.item_id} style={styles.menuItem}>
                <div>
                  <h3>{item.name}</h3>
                  <p>₹{Number(item.price).toFixed(2)}</p>
                  <span style={styles.available}>Available</span>
                </div>

                <div style={styles.actions}>
                  <button
                    onClick={() => editItem(item)}
                    style={styles.editButton}
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deleteItem(item)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                </div>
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
    color: '#243047',
    paddingBottom: '40px'
  },
  header: {
    background: '#ffffff',
    padding: '18px 6%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  logo: {
    color: '#2563eb',
    margin: 0
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px'
  },
  logout: {
    background: '#2563eb',
    color: 'white',
    border: 'none',
    padding: '10px 18px',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  container: {
    maxWidth: '1000px',
    margin: '35px auto',
    padding: '0 20px'
  },
  card: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    marginTop: '25px',
    boxShadow: '0 3px 12px rgba(0,0,0,0.05)'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
    flexWrap: 'wrap'
  },
  subtitle: {
    color: '#64748b',
    fontSize: '14px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    maxWidth: '450px'
  },
  input: {
    padding: '12px',
    border: '1px solid #d5dce8',
    borderRadius: '7px',
    fontSize: '15px'
  },
  addButton: {
    padding: '12px',
    background: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  refresh: {
    padding: '9px 16px',
    background: '#e8efff',
    color: '#2563eb',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  empty: {
    textAlign: 'center',
    padding: '35px 10px',
    color: '#64748b'
  },
  orderCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '20px',
    marginTop: '20px',
    background: '#ffffff'
  },
  orderTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap'
  },
  orderTitle: {
    margin: '0 0 5px',
    color: '#1e3a8a'
  },
  orderDate: {
    fontSize: '13px',
    color: '#64748b'
  },
  status: {
    padding: '7px 13px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  pending: {
    background: '#fef3c7',
    color: '#92400e'
  },
  accepted: {
    background: '#dcfce7',
    color: '#166534'
  },
  rejected: {
    background: '#fee2e2',
    color: '#991b1b'
  },
  orderDetails: {
    background: '#f8fafc',
    padding: '12px',
    borderRadius: '7px',
    marginTop: '12px',
    overflowWrap: 'anywhere',
    fontSize: '14px'
  },
  foodRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #e5eaf1',
    gap: '10px'
  },
  foodQuantity: {
    margin: '5px 0',
    color: '#64748b',
    fontSize: '13px'
  },
  total: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '16px 0',
    fontSize: '17px'
  },
  orderActions: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    marginTop: '10px'
  },
  acceptButton: {
    padding: '11px 18px',
    background: '#16a34a',
    color: 'white',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  rejectButton: {
    padding: '11px 18px',
    background: '#dc2626',
    color: 'white',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer'
  },
  menuItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #e5eaf1',
    padding: '16px 0',
    gap: '15px'
  },
  available: {
    color: 'green',
    fontSize: '13px'
  },
  actions: {
    display: 'flex',
    gap: '10px'
  },
  editButton: {
    padding: '9px 16px',
    background: '#e8efff',
    color: '#2563eb',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  deleteButton: {
    padding: '9px 16px',
    background: '#fee2e2',
    color: '#dc2626',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  message: {
    padding: '10px',
    background: '#e8f5e9',
    borderRadius: '6px',
    overflowWrap: 'anywhere'
  }
}

export default RestaurantDashboard
