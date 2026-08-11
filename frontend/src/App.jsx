//! frontend aur backend connect kr raha hun me
import './App.css'
import { useEffect, useState } from 'react'
//! charts ke liye recharts se import kiya
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

function App() {

  const [summary, setSummary] = useState("Connecting...");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [xmlProducts, setXmlProducts] = useState([]);
  const [countries, setCountries] = useState([]);

  const [activeCategory, setActiveCategory] = useState("All");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [shipments, setShipments] = useState([]);

  const [trendView, setTrendView] = useState("revenue");

  //! pagination ke liye
  const [pageNo, setPageNo] = useState(1);
  const rowsPerPage = 4;

  //! error/loading handle krne ke liye
  const [errMsg, setErrMsg] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  //! country search
  const [countryQuery, setCountryQuery] = useState("");

  //! order drilldown
  const [activeOrder, setActiveOrder] = useState(null);

  //! sidebar me active section highlight krne ke liye
  const [activeSection, setActiveSection] = useState("overview");

  const revenueTrend = {};

  orders.forEach((order) => {
    const date = order.order_date;

    const orderRevenue =
      order.items?.reduce(
        (total, item) =>
          total + Number(item.price || 0) * Number(item.qty || 0),
        0
      ) || 0;

    if (revenueTrend[date]) {
      revenueTrend[date] += orderRevenue;
    } else {
      revenueTrend[date] = orderRevenue;
    }
  });

  const revenueData = Object.entries(revenueTrend)
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, revenue]) => ({ date, revenue }));

  const orderTrend = {};

  orders.forEach((order) => {
    const date = order.order_date;

    if (orderTrend[date]) {
      orderTrend[date] += 1;
    } else {
      orderTrend[date] = 1;
    }
  });

  const orderChartData = Object.entries(orderTrend)
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, orders]) => ({ date, orders }));

  const trendData = trendView === "revenue" ? revenueData : orderChartData;

  const categoryRevenue = products.reduce((result, product) => {
    const category = product.category;

    const productRevenue = orders.reduce((total, order) => {
      const itemRevenue = order.items?.reduce((sum, item) => {
        if (item.product_id === product.ProductID) {
          return sum + Number(item.price) * Number(item.qty);
        }
        return sum;
      }, 0);

      return total + itemRevenue;
    }, 0);

    if (category) {
      result[category] = (result[category] || 0) + productRevenue;
    }

    return result;
  }, {});

  const categoryChartData = Object.entries(categoryRevenue).map(
    ([category, revenue]) => ({ category, revenue })
  );

  const categoryList = ["All", ...new Set(products.map((product) => product.category))];

  const visibleProducts =
    activeCategory === "All"
      ? products
      : products.filter((product) => product.category === activeCategory);

  const visibleOrders = orders.filter((order) => {
    const orderDate = order.order_date;

    const afterFrom = !fromDate || orderDate >= fromDate;
    const beforeTo = !toDate || orderDate <= toDate;

    return afterFrom && beforeTo;
  });

  //? delayed orders ginne ke liye
  const delayedCount = shipments.filter(
    (shipment) => shipment.status === "Delayed"
  ).length;

  //? delivery split pie chart data
  const deliverySplit = [
    {
      name: "Delivered",
      value: shipments.filter((shipment) => shipment.status === "Delivered").length
    },
    {
      name: "Delayed",
      value: shipments.filter((shipment) => shipment.status === "Delayed").length
    }
  ];

  const PIE_COLORS = ["#2E7D32", "#E53935"];

  const rupeeFormat = (number) => new Intl.NumberFormat("en-IN").format(number);

  //! pagination maths
  const pageCount = Math.ceil(visibleProducts.length / rowsPerPage);
  const rowStart = (pageNo - 1) * rowsPerPage;
  const pagedProducts = visibleProducts.slice(rowStart, rowStart + rowsPerPage);

  //! orders table ke sath shipment status jodna
  const ordersWithShipment = visibleOrders.map((order) => {
    const shipment = shipments.find((item) => item.order_id === order.order_id);
    return { ...order, shipment };
  });

  //! country search filter
  const matchedCountries = countries.filter((country) =>
    country.name?.toLowerCase().includes(countryQuery.toLowerCase())
  );

  //! average delivery days nikalna
  const avgDeliveryDays =
    shipments.length > 0
      ? (
          shipments.reduce((total, shipment) => total + shipment.delivery_days, 0) /
          shipments.length
        ).toFixed(1)
      : 0;

  const loadJson = (url, failMessage) =>
    fetch(url).then((response) => {
      if (!response.ok) {
        throw new Error(failMessage);
      }
      return response.json();
    });

  useEffect(() => {
    setIsLoading(true);

    Promise.all([
      loadJson("http://127.0.0.1:5000/api/dashboard-summary", "Dashboard summary fetch failed"),
      loadJson("http://127.0.0.1:5000/api/products", "Products fetch failed"),
      loadJson("http://127.0.0.1:5000/api/orders", "Orders fetch failed"),
      loadJson("http://127.0.0.1:5000/api/shipments", "Shipments fetch failed"),
      loadJson("http://127.0.0.1:5000/api/xml-products", "XML products fetch failed"),
      loadJson("http://127.0.0.1:5000/api/countries", "Countries fetch failed")
    ])
      .then(([summaryRes, productsRes, ordersRes, shipmentsRes, xmlRes, countriesRes]) => {
        setSummary(summaryRes.data);
        setProducts(productsRes);
        setOrders(ordersRes.orders);
        setShipments(shipmentsRes.data);
        setXmlProducts(xmlRes.data);
        setCountries(countriesRes.data);
      })
      .catch((error) => {
        setErrMsg(error.message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const navItems = [
    { key: "overview", label: "Overview", icon: "◧" },
    { key: "trend", label: "Trends", icon: "📈" },
    { key: "products", label: "Products", icon: "📦" },
    { key: "orders", label: "Orders", icon: "🧾" },
    { key: "countries", label: "Countries", icon: "🌍" }
  ];

  const goTo = (key) => {
    setActiveSection(key);
    const node = document.getElementById(key);
    if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="shell">

      {/* ---- Sidebar ---- */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-dot" />
          <div>
            <p className="brand-name">Kaira Retail</p>
            <span className="brand-sub">Ops Console</span>
          </div>
        </div>

        <nav className="side-nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              className={activeSection === item.key ? "side-link active" : "side-link"}
              onClick={() => goTo(item.key)}
            >
              <span className="side-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="side-footer">
          <p>Data refreshed live from Flask API</p>
        </div>
      </aside>

      {/* ---- Main column ---- */}
      <div className="main-col">

        <header className="topbar">
          <div>
            <h1>Sales &amp; Fulfilment Dashboard</h1>
            <p>CSV, XML and live API data, merged in one place</p>
          </div>

          <button className="refresh-btn" onClick={() => window.location.reload()}>
            <span>↻</span> Refresh Data
          </button>
        </header>

        {isLoading && <div className="loading-banner">Loading dashboard…</div>}

        {errMsg && (
          <div className="error-banner">
            <strong>Something went wrong</strong>
            <p>{errMsg}</p>
          </div>
        )}

        {summary && (
          <section id="overview" className="kpi-grid">

            <div className="kpi-card kpi-blue">
              <span className="kpi-tag">Overview</span>
              <p>Total Products</p>
              <h2>{rupeeFormat(summary.totalProducts)}</h2>
            </div>

            <div className="kpi-card kpi-purple">
              <span className="kpi-tag">Orders</span>
              <p>Total Orders</p>
              <h2>{rupeeFormat(summary.totalOrders)}</h2>
            </div>

            <div className="kpi-card kpi-amber">
              <span className="kpi-tag">Revenue</span>
              <p>Total Revenue</p>
              <h2>₹{rupeeFormat(summary.totalRevenue)}</h2>
            </div>

            <div className="kpi-card kpi-rose">
              <span className="kpi-tag">Attention</span>
              <p>Delayed Orders</p>
              <h2>{delayedCount}</h2>
            </div>

            <div className="kpi-card kpi-green">
              <span className="kpi-tag">Average</span>
              <p>Avg. Delivery</p>
              <h2>{avgDeliveryDays} days</h2>
            </div>

          </section>
        )}

        {/* ---- Trend + category + delivery ---- */}
        <section id="trend" className="chart-row">

          <div className="chart-card wide">
            <div className="card-head">
              <div>
                <h2>{trendView === "revenue" ? "Revenue Trend" : "Orders Trend"}</h2>
                <p>{trendView === "revenue" ? "Revenue generated from each order" : "Number of orders placed each day"}</p>
              </div>

              <div className="segmented">
                <button
                  className={trendView === "revenue" ? "active" : ""}
                  onClick={() => setTrendView("revenue")}
                >
                  Revenue
                </button>
                <button
                  className={trendView === "orders" ? "active" : ""}
                  onClick={() => setTrendView("orders")}
                >
                  Orders
                </button>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6C5CE7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6C5CE7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f6" />

                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#8892a6" }} tickLine={false} axisLine={false} />

                <YAxis
                  tick={{ fontSize: 12, fill: "#8892a6" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => (trendView === "revenue" ? `₹${value}` : value)}
                />

                <Tooltip
                  formatter={(value) =>
                    trendView === "revenue"
                      ? [`₹${rupeeFormat(value)}`, "Revenue"]
                      : [value, "Orders"]
                  }
                  contentStyle={{ borderRadius: "10px", border: "1px solid #eef0f6", boxShadow: "0 10px 30px rgba(20,20,50,0.08)" }}
                />

                <Area
                  type="monotone"
                  dataKey={trendView === "revenue" ? "revenue" : "orders"}
                  stroke="#6C5CE7"
                  strokeWidth={3}
                  fill="url(#trendFill)"
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="card-head">
              <div>
                <h2>Delivery Split</h2>
                <p>Delivered vs delayed shipments</p>
              </div>
            </div>

            {deliverySplit.some((d) => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={deliverySplit}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={4}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {deliverySplit.map((entry, index) => (
                      <Cell key={`slice-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="empty-message">No delivery data available</p>
            )}
          </div>

        </section>

        <section className="chart-card">
          <div className="card-head">
            <div>
              <h2>Category Revenue</h2>
              <p>Revenue generated by each product category</p>
            </div>
          </div>

          {categoryChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f6" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: "#8892a6" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#8892a6" }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [`₹${rupeeFormat(value)}`, "Revenue"]} />
                <Bar dataKey="revenue" fill="#00B894" radius={[8, 8, 0, 0]} barSize={46} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="empty-message">No category revenue data available</p>
          )}
        </section>

        {/* ---- Filters ---- */}
        <section className="filter-bar">
          <div>
            <h2>Filters</h2>
            <p>Narrow down products and orders</p>
          </div>

          <div className="filter-controls">
            <select
              value={activeCategory}
              onChange={(e) => {
                setActiveCategory(e.target.value);
                setPageNo(1);
              }}
            >
              {categoryList.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <div className="date-filter">
              <label>From</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPageNo(1); }}
              />
              <label>To</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPageNo(1); }}
              />
            </div>
          </div>
        </section>

        {/* ---- Products ---- */}
        <section id="products" className="data-card">
          <div className="card-head">
            <div>
              <h2>Products</h2>
              <p>Products loaded from CSV data</p>
            </div>
            <span className="count-pill">{visibleProducts.length} Products</span>
          </div>

          {products.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Product ID</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedProducts.map((product, index) => (
                    <tr key={index}>
                      {Object.values(product).map((value, i) => <td key={i}>{value}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pagination">
                <button onClick={() => setPageNo(pageNo - 1)} disabled={pageNo === 1}>Previous</button>
                <span>Page {pageNo} of {pageCount}</span>
                <button onClick={() => setPageNo(pageNo + 1)} disabled={pageNo === pageCount}>Next</button>
              </div>
            </div>
          ) : (
            <p className="empty-message">No products found</p>
          )}
        </section>

        {/* ---- Orders ---- */}
        <section id="orders" className="data-card">
          <div className="card-head">
            <div>
              <h2>Orders</h2>
              <p>Customer order information</p>
            </div>
            <span className="count-pill">{orders.length} Orders</span>
          </div>

          {orders.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total Qty</th>
                    <th>Delivery Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersWithShipment.map((order) => (
                    <tr key={order.order_id}>
                      <td>{order.order_id}</td>
                      <td>{order.customer?.name}</td>
                      <td>
                        {order.items?.map((item, index) => (
                          <div key={index}>{item.product_id} × {item.qty}</div>
                        ))}
                      </td>
                      <td>{order.items?.reduce((total, item) => total + item.qty, 0)}</td>
                      <td>
                        <span className={`status-chip ${order.shipment?.status?.toLowerCase() || "unknown"}`}>
                          {order.shipment?.status || "Not Available"}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => setActiveOrder(order)} className="details-btn">
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {activeOrder && (
                <div className="order-panel">
                  <div className="panel-head">
                    <h3>Order #{activeOrder.order_id}</h3>
                    <button onClick={() => setActiveOrder(null)}>Close</button>
                  </div>

                  <p><strong>Customer:</strong> {activeOrder.customer?.name}</p>
                  <p><strong>Order Date:</strong> {activeOrder.order_date}</p>
                  <p><strong>Delivery:</strong> {activeOrder.shipment?.status}</p>
                  <p><strong>Delivery Days:</strong> {activeOrder.shipment?.delivery_days}</p>

                  <h4>Items</h4>
                  {activeOrder.items?.map((item, index) => (
                    <div key={index}>{item.product_id} — {item.qty} × ₹{item.price}</div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="empty-message">No orders found</p>
          )}
        </section>

        {/* ---- XML products ---- */}
        <section className="data-card">
          <div className="card-head">
            <div>
              <h2>XML Products</h2>
              <p>Products loaded from XML data</p>
            </div>
            <span className="count-pill">{xmlProducts.length} Products</span>
          </div>

          {xmlProducts.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Product ID</th>
                    <th>Price</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {xmlProducts.map((product, index) => (
                    <tr key={index}>
                      <td>{product.name}</td>
                      <td>{product.id}</td>
                      <td>₹{product.price}</td>
                      <td>{product.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-message">No XML products found</p>
          )}
        </section>

        {/* ---- Countries ---- */}
        <section id="countries" className="data-card">
          <div className="card-head">
            <div>
              <h2>Countries</h2>
              <p>Data retrieved from REST Countries API</p>
              <input
                type="text"
                className="country-search"
                placeholder="Search country..."
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
              />
            </div>
            <span className="count-pill">{countries.length} Countries</span>
          </div>

          {countries.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Country</th>
                    <th>Capital</th>
                    <th>Region</th>
                    <th>Population</th>
                    <th>Area</th>
                    <th>Currency</th>
                    <th>Language</th>
                    <th>Density</th>
                  </tr>
                </thead>
                <tbody>
                  {matchedCountries.map((country, index) => (
                    <tr key={index}>
                      <td>{country.name}</td>
                      <td>{country.capital}</td>
                      <td>{country.region}</td>
                      <td>{rupeeFormat(country.population)}</td>
                      <td>{rupeeFormat(country.area)}</td>
                      <td>{country.currency}</td>
                      <td>{country.language}</td>
                      <td>{Number(country.population_density).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-message">No countries found</p>
          )}
        </section>

      </div>
    </div>
  )
}

export default App
