
import { useEffect, useMemo, useState } from 'react'
import Auth from './components/Auth'
import RestaurantDashboard from './components/RestaurantDashboard'
import DeliveryDashboard from './components/DeliveryDashboard'
import './App.css'

const API_URL = 'http://localhost:5000/api'

const categories = [
  { name: 'All', icon: '✦' },
  { name: 'South Indian', icon: '🍛' },
  { name: 'North Indian', icon: '🥘' },
  { name: 'Pizza', icon: '🍕' },
  { name: 'Burgers', icon: '🍔' },
  { name: 'Desserts', icon: '🍰' },
  { name: 'Healthy', icon: '🥗' },
]

const restaurantPresentation = {
  R001: {
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900',
    offer: 'CUSTOMER FAVOURITE',
  },
  R002: {
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900',
    offer: 'POPULAR PICK',
  },
}

function getCategory(cuisine = '', name = '') {
  const value = `${cuisine} ${name}`.toLowerCase()

  if (value.includes('south')) return 'South Indian'
  if (value.includes('north')) return 'North Indian'
  if (value.includes('pizza') || value.includes('italian')) return 'Pizza'
  if (value.includes('burger')) return 'Burgers'
  if (value.includes('dessert') || value.includes('bakery')) return 'Desserts'
  if (value.includes('healthy') || value.includes('salad')) return 'Healthy'

  return 'North Indian'
}

function App() {
  // AUTHENTICATION
  const [currentUser, setCurrentUser] = useState(null)

  // HOMEPAGE STATES
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  const [selectedRestaurant, setSelectedRestaurant] = useState(null)
  const [menuItems, setMenuItems] = useState([])
  const [menuLoading, setMenuLoading] = useState(false)
  const [menuError, setMenuError] = useState('')

  const [cart, setCart] = useState([])

  // CHECKOUT STATES
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')
  const [orderError, setOrderError] = useState(false)
  const [lastOrder, setLastOrder] = useState(null)

  // CUSTOMER ORDER TRACKING STATES
  const [customerOrders, setCustomerOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')

  // FETCH CUSTOMER ORDERS
  const fetchCustomerOrders = async () => {
    if (
      !currentUser?.access_token ||
      currentUser.role !== 'customer'
    ) {
      return
    }

    try {
      setOrdersLoading(true)
      setOrdersError('')

      const response = await fetch(`${API_URL}/customer/orders`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${currentUser.access_token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to retrieve your orders.'
        )
      }

      setCustomerOrders(data.orders || [])
    } catch (error) {
      setOrdersError(error.message)
    } finally {
      setOrdersLoading(false)
    }
  }

  // LOAD CUSTOMER ORDERS AFTER LOGIN
  useEffect(() => {
    if (currentUser?.role === 'customer') {
      fetchCustomerOrders()
    }
  }, [currentUser])

  // FETCH RESTAURANTS
  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        setLoading(true)
        setApiError('')

        const response = await fetch(
          `${API_URL}/customer/restaurants`
        )

        if (!response.ok) {
          throw new Error('Unable to fetch restaurants from the server.')
        }

        const data = await response.json()

        const formattedRestaurants = (data.restaurants || []).map(
          (restaurant) => {
            const presentation =
              restaurantPresentation[restaurant.restaurant_id] || {}

            return {
              id: restaurant.restaurant_id,
              restaurant_id: restaurant.restaurant_id,
              name: restaurant.name,
              cuisine: restaurant.cuisine || 'Cuisine details unavailable',
              category: getCategory(
                restaurant.cuisine,
                restaurant.name
              ),
              rating: restaurant.rating ?? 'New',
              image:
                presentation.image ||
                'https://images.unsplash.com/photo-1547592180-85f173990554?w=900',
              offer: presentation.offer || 'EXPLORE MENU',
              time: 'Delivery details soon',
              price: 'Menu available',
            }
          }
        )

        setRestaurants(formattedRestaurants)
      } catch (error) {
        setApiError(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchRestaurants()
  }, [])

  // SEARCH AND CATEGORY FILTERING
  const visibleRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const matchesCategory =
        category === 'All' || restaurant.category === category

      const query = search.trim().toLowerCase()

      const matchesSearch =
        !query ||
        restaurant.name.toLowerCase().includes(query) ||
        restaurant.cuisine.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [restaurants, category, search])

  // OPEN RESTAURANT MENU
  const openRestaurantMenu = async (restaurant) => {
    setSelectedRestaurant(restaurant)
    setMenuItems([])
    setMenuError('')
    setMenuLoading(true)

    setTimeout(() => {
      document.getElementById('restaurant-menu')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 100)

    try {
      const response = await fetch(
        `${API_URL}/customer/restaurants/${restaurant.restaurant_id}/menu`
      )

      if (!response.ok) {
        throw new Error('Unable to load this restaurant menu.')
      }

      const data = await response.json()
      setMenuItems(data.menu || [])
    } catch (error) {
      setMenuError(error.message)
    } finally {
      setMenuLoading(false)
    }
  }

  // ADD FOOD ITEM TO CART
  const addToCart = (item) => {
    const restaurantId =
      item.restaurant_id || selectedRestaurant?.restaurant_id

    const itemId = item.item_id ?? item.name

    setOrderMessage('')
    setOrderError(false)

    setCart((current) => {
      const existing = current.find(
        (cartItem) =>
          cartItem.item_id === itemId &&
          cartItem.restaurant_id === restaurantId
      )

      if (existing) {
        return current.map((cartItem) =>
          cartItem.item_id === itemId &&
          cartItem.restaurant_id === restaurantId
            ? {
                ...cartItem,
                quantity: cartItem.quantity + 1,
              }
            : cartItem
        )
      }

      return [
        ...current,
        {
          ...item,
          item_id: itemId,
          restaurant_id: restaurantId,
          quantity: 1,
        },
      ]
    })
  }

  // UPDATE FOOD QUANTITY
  const updateQuantity = (itemId, restaurantId, change) => {
    setOrderMessage('')
    setOrderError(false)

    setCart((current) =>
      current
        .map((item) =>
          item.item_id === itemId &&
          item.restaurant_id === restaurantId
            ? {
                ...item,
                quantity: item.quantity + change,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  // CART CALCULATIONS
  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const totalAmount = cart.reduce(
    (total, item) =>
      total + Number(item.price || 0) * item.quantity,
    0
  )

  // CHECKOUT
  const handleCheckout = async () => {
    if (!currentUser?.access_token) {
      setOrderError(true)
      setOrderMessage('Your login session is missing. Please log in again.')
      return
    }

    if (cart.length === 0) {
      setOrderError(true)
      setOrderMessage('Your cart is empty. Please add food items first.')
      return
    }

    const restaurantIds = [
      ...new Set(cart.map((item) => item.restaurant_id))
    ]

    if (restaurantIds.length !== 1 || !restaurantIds[0]) {
      setOrderError(true)
      setOrderMessage(
        'Please order items from one restaurant at a time.'
      )
      return
    }

    try {
      setCheckoutLoading(true)
      setOrderMessage('')
      setOrderError(false)
      setLastOrder(null)

      const response = await fetch(`${API_URL}/customer/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.access_token}`,
        },
        body: JSON.stringify({
          restaurant_id: restaurantIds[0],
          items: cart.map((item) => ({
            item_id: item.item_id,
            quantity: item.quantity,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to place your order.')
      }

      setLastOrder(data.order)
      setOrderMessage(
        `Your order has been placed successfully! Order ID: ${data.order.order_id}`
      )

      setCart([])

      // REFRESH ORDER HISTORY AFTER CHECKOUT
      await fetchCustomerOrders()
    } catch (error) {
      setOrderError(true)
      setOrderMessage(
        error.message || 'Something went wrong during checkout.'
      )
    } finally {
      setCheckoutLoading(false)
    }
  }

  // SCROLL TO RESTAURANTS
  const scrollToRestaurants = () => {
    document.getElementById('restaurants')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  // CLOSE RESTAURANT MENU
  const closeMenu = () => {
    setSelectedRestaurant(null)
    setMenuItems([])
    setMenuError('')
    scrollToRestaurants()
  }

  // LOGOUT
  const handleLogout = () => {
    setCurrentUser(null)
    setSelectedRestaurant(null)
    setMenuItems([])
    setCart([])
    setSearch('')
    setCategory('All')
    setOrderMessage('')
    setLastOrder(null)
    setOrderError(false)
    setCustomerOrders([])
    setOrdersError('')
    setOrdersLoading(false)
  }

  // AUTHENTICATION SCREEN
  if (!currentUser) {
    return <Auth onLogin={setCurrentUser} />
  }

  // RESTAURANT DASHBOARD
  if (currentUser.role === 'restaurant') {
    return (
      <RestaurantDashboard
        currentUser={currentUser}
        onLogout={handleLogout}
      />
    )
  }

  // DELIVERY PARTNER DASHBOARD
  if (currentUser.role === 'delivery') {
    return (
      <DeliveryDashboard
        currentUser={currentUser}
        onLogout={handleLogout}
      />
    )
  }

  // CUSTOMER DASHBOARD
  return (
    <div className="site">

      {/* HEADER */}
      <header className="topbar">
        <a className="logo" href="#home">
          <span className="logo-mark">b</span>
          <span>
            Bite<span className="logo-accent">Route</span>
          </span>
        </a>

        <nav className="main-nav">
          <a href="#home">Home</a>
          <a href="#restaurants">Restaurants</a>
          <a href="#my-orders">My Orders</a>
          <a href="#about">About us</a>
        </nav>

        <div className="nav-actions">
          <span style={{ fontSize: '12px', fontWeight: '600' }}>
            Hi, {currentUser.name}
          </span>

          <button
            className="cart-btn"
            onClick={() =>
              document.getElementById('shopping-cart')?.scrollIntoView({
                behavior: 'smooth',
              })
            }
          >
            <span>Bag</span>
            <span className="cart-count">{totalItems}</span>
          </button>

          <button
            className="cart-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="hero-label">
              <span className="live-dot"></span>
              YOUR CITY. YOUR FLAVOURS.
            </div>

            <h1>
              Good food.
              <br />
              <span>Good mood.</span>
              <br />
              Delivered.
            </h1>

            <p>
              From your favourite neighbourhood restaurant to
              your doorstep. Discover something delicious today
              with BiteRoute.
            </p>

            <div className="hero-buttons">
              <button
                className="primary-btn"
                onClick={scrollToRestaurants}
              >
                Explore restaurants <span>↗</span>
              </button>

              <a className="secondary-link" href="#about">
                How it works <span>→</span>
              </a>
            </div>

            <div className="hero-trust">
              <div className="trust-avatars">
                <span>🍽️</span>
                <span>🥗</span>
                <span>🍕</span>
              </div>

              <div>
                <strong>Made for every craving</strong>
                <small>Discover food you'll love.</small>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-main-image">
              <img
                src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1200"
                alt="A delicious freshly prepared meal"
              />
            </div>

            <div className="hero-floating-card">
              <span className="floating-icon">✦</span>
              <div>
                <strong>Something delicious</strong>
                <small>Just around the corner.</small>
              </div>
            </div>

            <div className="hero-side-note">
              MADE WITH LOVE <span>♥</span>
            </div>
          </div>
        </section>

        {/* SEARCH */}
        <section className="search-strip">
          <div className="search-heading">
            <span className="eyebrow">
              LET'S FIND YOUR NEXT FAVOURITE
            </span>
            <h2>What's on your mind?</h2>
          </div>

          <div className="search-box">
            <span className="search-icon">⌕</span>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants or cuisines..."
            />

            <button onClick={scrollToRestaurants}>
              Search
            </button>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="category-section">
          <div className="section-title">
            <div>
              <span className="eyebrow">EXPLORE YOUR CRAVINGS</span>
              <h2>What would you like today?</h2>
            </div>

            <span className="section-caption">
              A LITTLE SOMETHING FOR EVERYONE
            </span>
          </div>

          <div className="category-row">
            {categories.map((item) => (
              <button
                key={item.name}
                onClick={() => setCategory(item.name)}
                className={`category-chip ${
                  category === item.name ? 'active' : ''
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </button>
            ))}
          </div>
        </section>

        {/* RESTAURANTS */}
        <section className="restaurants-section" id="restaurants">
          <div className="section-title">
            <div>
              <span className="eyebrow">HANDPICKED FOR YOU</span>
              <h2>Restaurants to explore.</h2>

              <p className="section-description">
                Good places. Great flavours. Your next favourite meal awaits.
              </p>
            </div>

            <span className="restaurant-total">
              {loading
                ? 'Loading...'
                : `${visibleRestaurants.length} restaurants`}
            </span>
          </div>

          {loading && (
            <div className="empty-state">
              <h3>Finding delicious places...</h3>
              <p>Please wait while BiteRoute loads restaurants.</p>
            </div>
          )}

          {!loading && apiError && (
            <div className="empty-state">
              <h3>Unable to load restaurants</h3>
              <p>{apiError}</p>

              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {!loading && !apiError && (
            <>
              <div className="restaurant-grid">
                {visibleRestaurants.map((restaurant) => (
                  <article
                    className="restaurant-card"
                    key={restaurant.id}
                  >
                    <div className="restaurant-image">
                      <img
                        src={restaurant.image}
                        alt={restaurant.name}
                      />

                      <span className="offer-label">
                        {restaurant.offer}
                      </span>

                      <button
                        className="add-button"
                        onClick={() => openRestaurantMenu(restaurant)}
                        aria-label={`Open ${restaurant.name} menu`}
                      >
                        +
                      </button>
                    </div>

                    <div className="restaurant-details">
                      <div className="restaurant-name-line">
                        <h3>{restaurant.name}</h3>

                        <span className="rating-pill">
                          ★ {restaurant.rating}
                        </span>
                      </div>

                      <p className="restaurant-cuisine">
                        {restaurant.cuisine}
                      </p>

                      <div className="restaurant-info">
                        <span>◷ {restaurant.time}</span>
                        <span>{restaurant.price}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {visibleRestaurants.length === 0 && (
                <div className="empty-state">
                  <span>⌕</span>
                  <h3>Nothing found just yet!</h3>

                  <p>
                    Try another restaurant name or explore a different category.
                  </p>

                  <button
                    onClick={() => {
                      setSearch('')
                      setCategory('All')
                    }}
                  >
                    View all restaurants
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* RESTAURANT MENU */}
        {selectedRestaurant && (
          <section className="restaurants-section" id="restaurant-menu">
            <button className="secondary-link" onClick={closeMenu}>
              ← Back to restaurants
            </button>

            <div className="section-title">
              <div>
                <span className="eyebrow">EXPLORE THE MENU</span>
                <h2>{selectedRestaurant.name}</h2>

                <p className="section-description">
                  {selectedRestaurant.cuisine} · Choose your favourite food.
                </p>
              </div>
            </div>

            {menuLoading && (
              <div className="empty-state">
                <h3>Loading delicious food...</h3>
                <p>Please wait while we fetch the menu.</p>
              </div>
            )}

            {menuError && (
              <div className="empty-state">
                <h3>Unable to load menu</h3>
                <p>{menuError}</p>

                <button
                  onClick={() => openRestaurantMenu(selectedRestaurant)}
                >
                  Try again
                </button>
              </div>
            )}

            {!menuLoading && !menuError && menuItems.length === 0 && (
              <div className="empty-state">
                <h3>No menu items available yet.</h3>
                <p>This restaurant has not added its food items.</p>
              </div>
            )}

            {!menuLoading && !menuError && menuItems.length > 0 && (
              <div className="restaurant-grid">
                {menuItems.map((item, index) => (
                  <article
                    className="restaurant-card"
                    key={item.item_id || index}
                  >
                    <div className="restaurant-details">
                      <span className="eyebrow">FRESHLY PREPARED</span>
                      <h3>{item.name}</h3>

                      <p className="restaurant-cuisine">
                        {item.description || 'Delicious and freshly prepared.'}
                      </p>

                      <div className="restaurant-name-line">
                        <strong>
                          ₹{Number(item.price || 0).toFixed(2)}
                        </strong>

                        <button
                          className="add-button"
                          onClick={() =>
                            addToCart({
                              ...item,
                              restaurant_id: selectedRestaurant.restaurant_id,
                            })
                          }
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SHOPPING CART */}
        <section className="restaurants-section" id="shopping-cart">
          <div className="section-title">
            <div>
              <span className="eyebrow">YOUR FOOD SELECTION</span>
              <h2>Your Shopping Bag.</h2>

              <p className="section-description">
                Review your selected food items.
              </p>
            </div>

            <span className="restaurant-total">
              {totalItems} items
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="empty-state">
              <h3>Your bag is empty!</h3>
              <p>Explore restaurants and add something delicious.</p>

              <button onClick={scrollToRestaurants}>
                Explore restaurants
              </button>
            </div>
          ) : (
            <>
              <div className="restaurant-grid">
                {cart.map((item) => (
                  <article
                    className="restaurant-card"
                    key={`${item.restaurant_id}-${item.item_id}`}
                  >
                    <div className="restaurant-details">
                      <h3>{item.name}</h3>

                      <p>
                        ₹{Number(item.price || 0).toFixed(2)}
                      </p>

                      <div className="restaurant-name-line">
                        <button
                          className="add-button"
                          onClick={() =>
                            updateQuantity(
                              item.item_id,
                              item.restaurant_id,
                              -1
                            )
                          }
                        >
                          −
                        </button>

                        <strong>{item.quantity}</strong>

                        <button
                          className="add-button"
                          onClick={() =>
                            updateQuantity(
                              item.item_id,
                              item.restaurant_id,
                              1
                            )
                          }
                        >
                          +
                        </button>
                      </div>

                      <p>
                        Subtotal: ₹
                        {(
                          Number(item.price || 0) * item.quantity
                        ).toFixed(2)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="section-title">
                <h2>Total: ₹{totalAmount.toFixed(2)}</h2>

                <button
                  className="primary-btn"
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading
                    ? 'Placing Order...'
                    : 'Proceed to Checkout →'}
                </button>
              </div>
            </>
          )}

          {/* CHECKOUT MESSAGE */}
          {orderMessage && (
            <div
              className="empty-state"
              role="status"
              aria-live="polite"
            >
              <h3>
                {orderError ? 'Checkout unsuccessful' : 'Order confirmation'}
              </h3>
              <p>{orderMessage}</p>

              {lastOrder && (
                <>
                  <p>
                    Restaurant: {lastOrder.restaurant_name}
                  </p>
                  <p>
                    Order total: ₹
                    {Number(lastOrder.total_amount).toFixed(2)}
                  </p>
                  <p>
                    Status: {lastOrder.status}
                  </p>
                </>
              )}
            </div>
          )}
        </section>

        {/* MY ORDERS - CUSTOMER DELIVERY TRACKING */}
        <section className="restaurants-section" id="my-orders">
          <div className="section-title">
            <div>
              <span className="eyebrow">YOUR FOOD JOURNEY</span>
              <h2>My Orders.</h2>

              <p className="section-description">
                Track your orders from restaurant confirmation to doorstep delivery.
              </p>
            </div>

            <button
              className="primary-btn"
              onClick={fetchCustomerOrders}
              disabled={ordersLoading}
            >
              {ordersLoading ? 'Refreshing...' : '↻ Refresh Orders'}
            </button>
          </div>

          {ordersError && (
            <div className="empty-state">
              <h3>Unable to load orders</h3>
              <p>{ordersError}</p>

              <button onClick={fetchCustomerOrders}>
                Try again
              </button>
            </div>
          )}

          {ordersLoading &&
            customerOrders.length === 0 &&
            !ordersError && (
              <div className="empty-state">
                <h3>Loading your orders...</h3>
                <p>Please wait while we retrieve your orders.</p>
              </div>
            )}

          {!ordersLoading &&
            !ordersError &&
            customerOrders.length === 0 && (
              <div className="empty-state">
                <h3>No orders yet!</h3>
                <p>Your placed orders will appear here.</p>

                <button onClick={scrollToRestaurants}>
                  Explore restaurants
                </button>
              </div>
            )}

          <div className="restaurant-grid">
            {customerOrders.map((order) => {
              const orderStatus = (
                order.status || 'Pending'
              ).toLowerCase()

              const deliveryStatus = (
                order.delivery_status || 'Not Assigned'
              ).toLowerCase()

              const rejected = orderStatus === 'rejected'

              const steps = [
                {
                  label: 'Order Placed',
                  description: 'Your order has been received.',
                  completed: true,
                },
                {
                  label: 'Restaurant Accepted',
                  description:
                    orderStatus === 'rejected'
                      ? 'The restaurant rejected this order.'
                      : 'Waiting for restaurant confirmation.',
                  completed: orderStatus === 'accepted',
                },
                {
                  label: 'Delivery Partner Assigned',
                  description: 'A delivery partner will collect your order.',
                  completed: [
                    'assigned',
                    'picked up',
                    'delivered',
                  ].includes(deliveryStatus),
                },
                {
                  label: 'Picked Up',
                  description: 'Your food is on its way!',
                  completed: [
                    'picked up',
                    'delivered',
                  ].includes(deliveryStatus),
                },
                {
                  label: 'Delivered',
                  description: 'Your order has reached its destination.',
                  completed: deliveryStatus === 'delivered',
                },
              ]

              const orderStatusStyle = {
                pending: {
                  background: '#fff3cd',
                  color: '#856404',
                },
                accepted: {
                  background: '#d4edda',
                  color: '#155724',
                },
                rejected: {
                  background: '#f8d7da',
                  color: '#721c24',
                },
              }

              const statusStyle =
                orderStatusStyle[orderStatus] ||
                orderStatusStyle.pending

              return (
                <article
                  className="restaurant-card"
                  key={order.order_id}
                >
                  <div className="restaurant-details">

                    {/* ORDER HEADER */}
                    <div className="restaurant-name-line">
                      <h3>{order.restaurant_name}</h3>

                      <span
                        style={{
                          ...statusStyle,
                          padding: '7px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          textTransform: 'capitalize',
                        }}
                      >
                        {order.status || 'Pending'}
                      </span>
                    </div>

                    <p className="restaurant-cuisine">
                      Order ID: {order.order_id}
                    </p>

                    <p className="restaurant-cuisine">
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString()
                        : ''}
                    </p>

                    <hr />

                    {/* ORDERED ITEMS */}
                    <h4>Ordered Items</h4>

                    {(order.items || []).map((item, index) => (
                      <div
                        key={item.item_id || index}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '8px 0',
                        }}
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>

                        <strong>
                          ₹{Number(item.subtotal || 0).toFixed(2)}
                        </strong>
                      </div>
                    ))}

                    <hr />

                    {/* TOTAL */}
                    <div className="restaurant-name-line">
                      <strong>Total Amount</strong>

                      <strong>
                        ₹{Number(order.total_amount || 0).toFixed(2)}
                      </strong>
                    </div>

                    <hr />

                    {/* DELIVERY TIMELINE */}
                    <h4 style={{ marginBottom: '18px' }}>
                      Delivery Tracking
                    </h4>

                    {rejected ? (
                      <div
                        style={{
                          padding: '14px',
                          background: '#f8d7da',
                          color: '#721c24',
                          borderRadius: '10px',
                        }}
                      >
                        <strong>Order Rejected</strong>

                        <p style={{ marginTop: '5px' }}>
                          Unfortunately, the restaurant could not accept your order.
                        </p>
                      </div>
                    ) : (
                      <div style={{ padding: '5px 0' }}>
                        {steps.map((step, index) => (
                          <div
                            key={step.label}
                            style={{
                              display: 'flex',
                              gap: '13px',
                              minHeight:
                                index === steps.length - 1
                                  ? 'auto'
                                  : '65px',
                            }}
                          >
                            {/* TIMELINE CIRCLE AND LINE */}
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                width: '22px',
                                flexShrink: 0,
                              }}
                            >
                              <div
                                style={{
                                  width: '21px',
                                  height: '21px',
                                  borderRadius: '50%',
                                  background: step.completed
                                    ? '#218838'
                                    : '#e5e7eb',
                                  color: step.completed
                                    ? '#fff'
                                    : '#777',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '12px',
                                  fontWeight: 'bold',
                                }}
                              >
                                {step.completed ? '✓' : index + 1}
                              </div>

                              {index !== steps.length - 1 && (
                                <div
                                  style={{
                                    width: '2px',
                                    flex: 1,
                                    minHeight: '35px',
                                    background: step.completed
                                      ? '#218838'
                                      : '#e5e7eb',
                                  }}
                                />
                              )}
                            </div>

                            {/* TIMELINE DESCRIPTION */}
                            <div style={{ paddingBottom: '15px' }}>
                              <strong
                                style={{
                                  color: step.completed
                                    ? '#218838'
                                    : '#777',
                                  fontSize: '13px',
                                }}
                              >
                                {step.label}
                              </strong>

                              <p
                                style={{
                                  fontSize: '12px',
                                  color: '#888',
                                  marginTop: '3px',
                                }}
                              >
                                {step.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* CURRENT DELIVERY STATUS */}
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '12px',
                        borderRadius: '10px',
                        background: '#f3f7f4',
                      }}
                    >
                      <strong style={{ fontSize: '13px' }}>
                        Current Delivery Status
                      </strong>

                      <p
                        style={{
                          marginTop: '5px',
                          fontWeight: 'bold',
                          color: rejected ? '#b42318' : '#218838',
                          textTransform: 'capitalize',
                        }}
                      >
                        {rejected
                          ? 'Order Rejected'
                          : order.delivery_status || 'Waiting for Delivery Assignment'}
                      </p>

                      {order.delivery_partner_id && (
                        <p
                          style={{
                            fontSize: '12px',
                            marginTop: '5px',
                          }}
                        >
                          Delivery Partner: {order.delivery_partner_id}
                        </p>
                      )}
                    </div>

                    {/* ORDER MESSAGE */}
                    <p
                      style={{
                        marginTop: '15px',
                        fontSize: '13px',
                      }}
                    >
                      {orderStatus === 'pending' &&
                        'Your order is waiting for restaurant confirmation.'}

                      {orderStatus === 'accepted' &&
                        deliveryStatus === 'not assigned' &&
                        'Great! The restaurant accepted your order. Waiting for a delivery partner.'}

                      {deliveryStatus === 'assigned' &&
                        'A delivery partner has accepted your order.'}

                      {deliveryStatus === 'picked up' &&
                        'Your food has been picked up and is on its way!'}

                      {deliveryStatus === 'delivered' &&
                        'Your order has been successfully delivered. Enjoy your meal!'}

                      {rejected &&
                        'Sorry! The restaurant has rejected your order.'}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section" id="about">
          <div className="how-heading">
            <span className="eyebrow">THE BITEROUTE EXPERIENCE</span>

            <h2>
              Your food journey,
              <br />
              made simpler.
            </h2>

            <p>
              One connected platform bringing customers,
              restaurants and delivery partners together.
            </p>
          </div>

          <div className="how-grid">
            <article className="how-card">
              <span className="how-number">01</span>
              <div className="how-icon">⌕</div>
              <h3>Discover</h3>

              <p>
                Find restaurants, explore menus and choose what you love.
              </p>
            </article>

            <article className="how-card highlighted">
              <span className="how-number">02</span>
              <div className="how-icon">♡</div>
              <h3>Order</h3>

              <p>
                Place your order through a simple and convenient experience.
              </p>
            </article>

            <article className="how-card">
              <span className="how-number">03</span>
              <div className="how-icon">↗</div>
              <h3>Enjoy</h3>

              <p>
                Follow your delivery journey and enjoy food at your doorstep.
              </p>
            </article>
          </div>
        </section>

        {/* ROLES */}
        <section className="role-section">
          <div>
            <span className="eyebrow">
              ONE PLATFORM, THREE EXPERIENCES
            </span>

            <h2>Everyone has a place at BiteRoute.</h2>
          </div>

          <div className="role-grid">
            <div className="role-card">
              <span>01 / CUSTOMER</span>
              <h3>Your cravings, your choice.</h3>

              <p>
                Explore restaurants, order meals and follow your deliveries.
              </p>
            </div>

            <div className="role-card">
              <span>02 / RESTAURANT</span>
              <h3>Your kitchen, connected.</h3>

              <p>
                Manage menus, receive orders and keep your business moving.
              </p>
            </div>

            <div className="role-card">
              <span>03 / DELIVERY PARTNER</span>
              <h3>Deliver a little happiness.</h3>

              <p>
                View assigned orders and update delivery progress.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-top">
          <a className="logo footer-logo" href="#home">
            <span className="logo-mark">b</span>

            <span>
              Bite<span className="logo-accent">Route</span>
            </span>
          </a>

          <p>Good food finds its way.</p>

          <a href="#home" className="back-top">
            BACK TO TOP ↑
          </a>
        </div>

        <div className="footer-bottom">
          <span>© 2026 BiteRoute. All rights reserved.</span>
          <span>Made for food lovers.</span>
        </div>
      </footer>
    </div>
  )
}

export default App
