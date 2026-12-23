
import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000/api'

function CustomerDashboard() {
  const [restaurants, setRestaurants] = useState([])
  const [selectedRestaurant, setSelectedRestaurant] = useState(null)
  const [menu, setMenu] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [menuLoading, setMenuLoading] = useState(false)
  const [error, setError] = useState('')

  // Load restaurants from Flask
  useEffect(() => {
    fetch(`${API_URL}/customer/restaurants`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load restaurants')
        }
        return response.json()
      })
      .then((data) => {
        setRestaurants(data.restaurants || [])
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // Load selected restaurant menu
  const openRestaurant = async (restaurant) => {
    setSelectedRestaurant(restaurant)
    setMenu([])
    setMenuLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/customer/restaurants/${restaurant.restaurant_id}/menu`
      )

      if (!response.ok) {
        throw new Error('Unable to load this restaurant menu')
      }

      const data = await response.json()
      setMenu(data.menu || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setMenuLoading(false)
    }
  }

  // Add food item to cart
  const addToCart = (item) => {
    setCart((current) => {
      const existing = current.find(
        (cartItem) => cartItem.item_id === item.item_id
      )

      if (existing) {
        return current.map((cartItem) =>
          cartItem.item_id === item.item_id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      }

      return [...current, { ...item, quantity: 1 }]
    })
  }

  // Change item quantity
  const updateQuantity = (itemId, change) => {
    setCart((current) =>
      current
        .map((item) =>
          item.item_id === itemId
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const totalAmount = cart.reduce(
    (total, item) => total + Number(item.price || 0) * item.quantity,
    0
  )

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.logo}>
            Bite<span style={{ color: '#d28b48' }}>Route</span>
          </h1>
          <p style={styles.tagline}>Your food, your journey.</p>
        </div>

        <div style={styles.cartSummary}>
          🛒 {totalItems} items
          <strong>₹{totalAmount.toFixed(2)}</strong>
        </div>
      </header>

      <main style={styles.container}>
        <section style={styles.welcome}>
          <span style={styles.eyebrow}>CUSTOMER DASHBOARD</span>
          <h2>What are you craving today?</h2>
          <p>Discover restaurants and find your next favourite meal.</p>
        </section>

        {error && <p style={styles.error}>{error}</p>}

        {!selectedRestaurant && (
          <section>
            <h2 style={styles.sectionHeading}>Explore Restaurants</h2>

            {loading ? (
              <p>Loading restaurants...</p>
            ) : restaurants.length === 0 ? (
              <p>No restaurants are currently available.</p>
            ) : (
              <div style={styles.grid}>
                {restaurants.map((restaurant) => (
                  <article
                    key={restaurant.restaurant_id}
                    style={styles.card}
                  >
                    <div style={styles.foodImage}>🍽️</div>

                    <div style={styles.cardContent}>
                      <h3>{restaurant.name}</h3>
                      <p>{restaurant.cuisine}</p>
                      <p>⭐ {restaurant.rating}</p>

                      <button
                        style={styles.primaryButton}
                        onClick={() => openRestaurant(restaurant)}
                      >
                        View Menu →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {selectedRestaurant && (
          <section style={styles.menuSection}>
            <button
              style={styles.backButton}
              onClick={() => {
                setSelectedRestaurant(null)
                setMenu([])
                setError('')
              }}
            >
              ← Back to restaurants
            </button>

            <h2>{selectedRestaurant.name}</h2>
            <p>{selectedRestaurant.cuisine}</p>

            <h3 style={styles.sectionHeading}>Available Menu</h3>

            {menuLoading ? (
              <p>Loading menu...</p>
            ) : menu.length === 0 ? (
              <p>
                No menu items are available yet for this restaurant.
              </p>
            ) : (
              <div style={styles.menuList}>
                {menu.map((item, index) => (
                  <article
                    key={item.item_id || index}
                    style={styles.menuCard}
                  >
                    <div>
                      <h3>{item.name}</h3>
                      <p>{item.description || 'Freshly prepared'}</p>
                      <strong>₹{item.price}</strong>
                    </div>

                    <button
                      style={styles.addButton}
                      onClick={() => addToCart(item)}
                    >
                      + Add
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <section style={styles.cartSection}>
          <h2 style={styles.sectionHeading}>Your Shopping Cart</h2>

          {cart.length === 0 ? (
            <p>Your cart is empty. Add something delicious!</p>
          ) : (
            <>
              {cart.map((item) => (
                <div
                  key={item.item_id}
                  style={styles.cartItem}
                >
                  <div>
                    <strong>{item.name}</strong>
                    <p>
                      ₹{Number(item.price || 0).toFixed(2)}
                    </p>
                  </div>

                  <div style={styles.quantityControls}>
                    <button
                      onClick={() => updateQuantity(item.item_id, -1)}
                    >
                      −
                    </button>

                    <strong>{item.quantity}</strong>

                    <button
                      onClick={() => updateQuantity(item.item_id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <div style={styles.total}>
                <strong>Total Amount</strong>
                <strong>₹{totalAmount.toFixed(2)}</strong>
              </div>

              <button
                style={styles.checkoutButton}
                onClick={() =>
                  alert(
                    'Cart prepared! Checkout and order placement will be connected in the next step.'
                  )
                }
              >
                Proceed to Checkout →
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8f7f2',
    color: '#24372d',
    fontFamily: 'Arial, sans-serif',
  },
  header: {
    background: '#ffffff',
    padding: '20px 7%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  logo: {
    fontSize: '28px',
    color: '#254b38',
    margin: 0,
  },
  tagline: {
    margin: '5px 0 0',
    color: '#777',
    fontSize: '13px',
  },
  cartSummary: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    alignItems: 'flex-end',
    fontWeight: 'bold',
  },
  container: {
    maxWidth: '1100px',
    margin: 'auto',
    padding: '45px 25px',
  },
  welcome: {
    background: '#e8eee6',
    padding: '35px',
    borderRadius: '18px',
    marginBottom: '40px',
  },
  eyebrow: {
    color: '#b47b43',
    fontSize: '12px',
    fontWeight: 'bold',
    letterSpacing: '2px',
  },
  error: {
    color: '#b42318',
    background: '#feeceb',
    padding: '12px',
    borderRadius: '8px',
  },
  sectionHeading: {
    marginBottom: '20px',
    color: '#254b38',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
    gap: '22px',
  },
  card: {
    background: '#fff',
    borderRadius: '15px',
    overflow: 'hidden',
    boxShadow: '0 4px 15px rgba(0,0,0,0.06)',
  },
  foodImage: {
    height: '115px',
    background: '#e9eee7',
    display: 'grid',
    placeItems: 'center',
    fontSize: '48px',
  },
  cardContent: {
    padding: '20px',
  },
  primaryButton: {
    background: '#28513b',
    color: '#fff',
    border: 'none',
    padding: '11px 18px',
    borderRadius: '7px',
    marginTop: '10px',
    cursor: 'pointer',
  },
  menuSection: {
    background: '#fff',
    padding: '25px',
    borderRadius: '15px',
    marginBottom: '35px',
  },
  backButton: {
    border: 'none',
    background: 'transparent',
    color: '#28513b',
    cursor: 'pointer',
    marginBottom: '20px',
    fontWeight: 'bold',
  },
  menuList: {
    display: 'grid',
    gap: '12px',
  },
  menuCard: {
    border: '1px solid #e8e8e2',
    borderRadius: '10px',
    padding: '18px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
  },
  addButton: {
    background: '#e8eee6',
    color: '#28513b',
    border: 'none',
    padding: '10px 17px',
    borderRadius: '7px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  cartSection: {
    background: '#fff',
    padding: '25px',
    borderRadius: '15px',
    marginTop: '35px',
  },
  cartItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #eee',
    padding: '15px 0',
    gap: '15px',
  },
  quantityControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  total: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '20px 0',
    fontSize: '18px',
  },
  checkoutButton: {
    width: '100%',
    padding: '14px',
    background: '#28513b',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
}

export default CustomerDashboard
