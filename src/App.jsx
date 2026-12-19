
import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard, Map, AlertTriangle, Activity, Package,
  Route, Building2, Users, Settings, Bell, Plus, Search,
  RefreshCw, CheckCircle, Clock, XCircle, Edit, Trash2,
  X, Save, Phone, MapPin, ShieldAlert, Truck, Droplets,
  HeartPulse, Eye, ChevronRight, Siren, Radio, Zap,
  Menu, Ambulance, Waves, Home, Navigation, TrendingUp
} from "lucide-react";
import "./App.css";

const API = "http://127.0.0.1:8000";

const NAV_ITEMS = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Disaster Map", icon: Map },
  { name: "Emergency Requests", icon: AlertTriangle },
  { name: "Risk Monitoring", icon: Activity },
  { name: "Resources", icon: Package },
  { name: "Route Optimization", icon: Route },
  { name: "Shelter Management", icon: Building2 },
  { name: "Rescue Teams", icon: Users },
  { name: "Notifications", icon: Bell },
  { name: "Settings", icon: Settings }
];

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Request failed");
  }

  return data;
}

function formatDate(date) {
  if (!date) return "N/A";
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function StatusBadge({ status }) {
  const value = String(status || "Unknown").toLowerCase();
  let className = "neutral";

  if (["resolved", "available", "active"].includes(value)) {
    className = "success";
  } else if (["pending", "in_progress", "maintenance"].includes(value)) {
    className = "warning";
  } else if (["unavailable", "critical"].includes(value)) {
    className = "danger";
  }

  return (
    <span className={`status-badge ${className}`}>
      {String(status || "Unknown").replace("_", " ")}
    </span>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="vitalis-modal-overlay" onClick={onClose}>
      <div className="vitalis-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vitalis-modal-header">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="vitalis-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={23} />
      </div>
      <div>
        <p className="stat-title">{title}</p>
        <h2>{value}</h2>
        <span className="stat-subtitle">{subtitle}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [emergencies, setEmergencies] = useState([]);
  const [resources, setResources] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [emergencyForm, setEmergencyForm] = useState({
    name: "",
    phone: "",
    emergency_type: "Medical",
    severity: "High",
    location: "",
    description: ""
  });

  const [resourceForm, setResourceForm] = useState({
    name: "",
    resource_type: "Ambulance",
    quantity: 1,
    location: "",
    status: "Available"
  });

  const [shelterForm, setShelterForm] = useState({
    name: "",
    location: "",
    capacity: 100,
    occupied: 0,
    status: "Available"
  });

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const [emergencyData, resourceData, shelterData, analyticsData] =
        await Promise.all([
          apiRequest("/emergencies"),
          apiRequest("/resources"),
          apiRequest("/shelters"),
          apiRequest("/analytics")
        ]);

      setEmergencies(Array.isArray(emergencyData) ? emergencyData : []);
      setResources(Array.isArray(resourceData) ? resourceData : []);
      setShelters(Array.isArray(shelterData) ? shelterData : []);
      setAnalytics(analyticsData || {});
    } catch (err) {
      setError(err.message || "Backend connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => loadData(false), 15000);
    return () => clearInterval(interval);
  }, [loadData]);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  async function handleEmergencySubmit(e) {
    e.preventDefault();

    try {
      await apiRequest("/sos", {
        method: "POST",
        body: JSON.stringify(emergencyForm)
      });

      setModal("");
      setEmergencyForm({
        name: "",
        phone: "",
        emergency_type: "Medical",
        severity: "High",
        location: "",
        description: ""
      });

      await loadData(false);
      showNotice("Emergency request submitted successfully.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function updateEmergencyStatus(item, status) {
    try {
      await apiRequest(
        `/emergencies/${item.id}/status?status=${encodeURIComponent(status)}`,
        { method: "PATCH" }
      );

      await loadData(false);
      showNotice(`Emergency marked as ${status}.`);
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function saveResource(e) {
    e.preventDefault();

    try {
      const payload = {
        ...resourceForm,
        quantity: Number(resourceForm.quantity)
      };

      if (editingItem) {
        await apiRequest(`/resources/${editingItem.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/resources", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      setModal("");
      setEditingItem(null);
      await loadData(false);
      showNotice("Resource saved successfully.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function deleteResource(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return;

    try {
      await apiRequest(`/resources/${item.id}`, {
        method: "DELETE"
      });

      await loadData(false);
      showNotice("Resource deleted successfully.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function saveShelter(e) {
    e.preventDefault();

    try {
      const payload = {
        ...shelterForm,
        capacity: Number(shelterForm.capacity),
        occupied: Number(shelterForm.occupied)
      };

      if (editingItem) {
        await apiRequest(`/shelters/${editingItem.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/shelters", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      setModal("");
      setEditingItem(null);
      await loadData(false);
      showNotice("Shelter saved successfully.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  async function deleteShelter(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return;

    try {
      await apiRequest(`/shelters/${item.id}`, {
        method: "DELETE"
      });

      await loadData(false);
      showNotice("Shelter deleted successfully.");
    } catch (err) {
      showNotice(err.message);
    }
  }

  function openResourceModal(item = null) {
    setEditingItem(item);
    setResourceForm(item ? {
      name: item.name || "",
      resource_type: item.resource_type || "Ambulance",
      quantity: item.quantity ?? 1,
      location: item.location || "",
      status: item.status || "Available"
    } : {
      name: "",
      resource_type: "Ambulance",
      quantity: 1,
      location: "",
      status: "Available"
    });
    setModal("resource");
  }

  function openShelterModal(item = null) {
    setEditingItem(item);
    setShelterForm(item ? {
      name: item.name || "",
      location: item.location || "",
      capacity: item.capacity ?? 100,
      occupied: item.occupied ?? 0,
      status: item.status || "Available"
    } : {
      name: "",
      location: "",
      capacity: 100,
      occupied: 0,
      status: "Available"
    });
    setModal("shelter");
  }

  const activeEmergencies = emergencies.filter(
    item => ["pending", "in_progress"].includes(
      String(item.status).toLowerCase()
    )
  );

  const availableResources = resources.filter(
    item => String(item.status).toLowerCase() === "available"
  );

  const availableQuantity = availableResources.reduce(
    (sum, item) => sum + Number(item.quantity || 0), 0
  );

  const availableShelters = shelters.filter(
    item => Number(item.capacity || 0) > Number(item.occupied || 0)
  );

  const rescueTeams = resources.filter(
    item => String(item.resource_type || "").toLowerCase().includes("team")
  );

  const filteredEmergencies = emergencies.filter(item =>
    [
      item.name, item.phone, item.location,
      item.emergency_type, item.status
    ].join(" ").toLowerCase().includes(search.toLowerCase())
  );

  const filteredResources = resources.filter(item =>
    [
      item.name, item.resource_type, item.location, item.status
    ].join(" ").toLowerCase().includes(search.toLowerCase())
  );

  const filteredShelters = shelters.filter(item =>
    [item.name, item.location, item.status]
      .join(" ").toLowerCase().includes(search.toLowerCase())
  );

  function openEmergencyModal() {
    setModal("emergency");
  }

  function renderDashboard() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">OVERVIEW</p>
            <h1>Disaster Response Dashboard</h1>
            <p>Monitor emergencies and coordinate response operations.</p>
          </div>
          <button className="primary-btn" onClick={openEmergencyModal}>
            <Plus size={18} /> New SOS Request
          </button>
        </div>

        <div className="stats-grid">
          <StatCard
            title="Active Emergencies"
            value={activeEmergencies.length}
            icon={AlertTriangle}
            color="red"
            subtitle="Pending + In Progress"
          />
          <StatCard
            title="Available Resources"
            value={availableQuantity}
            icon={Package}
            color="blue"
            subtitle="Available inventory units"
          />
          <StatCard
            title="Rescue Teams"
            value={rescueTeams.reduce((sum, item) => sum + Number(item.quantity || 0), 0)}
            icon={Users}
            color="green"
            subtitle="Registered team units"
          />
          <StatCard
            title="Available Shelters"
            value={availableShelters.length}
            icon={Building2}
            color="orange"
            subtitle="Shelters with free capacity"
          />
        </div>

        <div className="dashboard-grid">
          <section className="content-card">
            <div className="section-header">
              <div>
                <h2>Recent Emergency Requests</h2>
                <p>Latest incident reports from the system</p>
              </div>
              <button className="text-btn" onClick={() => setActivePage("Emergency Requests")}>
                View all <ChevronRight size={16} />
              </button>
            </div>

            {emergencies.length === 0 ? (
              <div className="empty-state">
                <ShieldAlert size={35} />
                <h3>No emergencies reported</h3>
                <p>New SOS requests will appear here.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Incident</th>
                      <th>Location</th>
                      <th>Severity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emergencies.slice(0, 6).map(item => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.emergency_type}</small>
                        </td>
                        <td>{item.location}</td>
                        <td>{item.severity}</td>
                        <td><StatusBadge status={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="content-card">
            <div className="section-header">
              <div>
                <h2>Response Overview</h2>
                <p>Current operational status</p>
              </div>
              <Activity size={21} />
            </div>
            <div className="overview-list">
              <div className="overview-item">
                <span><AlertTriangle size={18} /> Active incidents</span>
                <strong>{activeEmergencies.length}</strong>
              </div>
              <div className="overview-item">
                <span><Package size={18} /> Resource categories</span>
                <strong>{resources.length}</strong>
              </div>
              <div className="overview-item">
                <span><Building2 size={18} /> Registered shelters</span>
                <strong>{shelters.length}</strong>
              </div>
              <div className="overview-item">
                <span><CheckCircle size={18} /> Resolved incidents</span>
                <strong>{emergencies.filter(x => x.status === "Resolved").length}</strong>
              </div>
            </div>
            <div className="info-note">
              <Radio size={17} />
              Data is synchronized with the VITALIS backend every 15 seconds.
            </div>
          </section>
        </div>
      </>
    );
  }

  function renderEmergencies() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">INCIDENT CONTROL</p>
            <h1>Emergency Requests</h1>
            <p>Review, prioritize and update reported emergencies.</p>
          </div>
          <button className="primary-btn" onClick={openEmergencyModal}>
            <Plus size={18} /> Create SOS
          </button>
        </div>

        <section className="content-card">
          <div className="section-header">
            <h2>All Emergency Reports ({emergencies.length})</h2>
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search incidents..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filteredEmergencies.length === 0 ? (
            <div className="empty-state">
              <AlertTriangle size={35} />
              <h3>No matching requests</h3>
              <p>Try another search or create a new SOS request.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Person</th>
                    <th>Emergency</th>
                    <th>Location</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Reported</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmergencies.map(item => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        <strong>{item.name}</strong>
                        <small>{item.phone}</small>
                      </td>
                      <td>{item.emergency_type}</td>
                      <td>{item.location}</td>
                      <td>{item.severity}</td>
                      <td><StatusBadge status={item.status} /></td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <div className="action-group">
                          {item.status === "Pending" && (
                            <button
                              className="small-action blue"
                              onClick={() => updateEmergencyStatus(item, "In Progress")}
                            >
                              Review
                            </button>
                          )}
                          {item.status === "In Progress" && (
                            <button
                              className="small-action green"
                              onClick={() => updateEmergencyStatus(item, "Resolved")}
                            >
                              Resolve
                            </button>
                          )}
                          {item.status === "Resolved" && (
                            <span className="muted-text">Completed</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </>
    );
  }

  function renderResources() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">RESOURCE CONTROL</p>
            <h1>Resource Management</h1>
            <p>Track and manage emergency response inventory.</p>
          </div>
          <button className="primary-btn" onClick={() => openResourceModal()}>
            <Plus size={18} /> Add Resource
          </button>
        </div>

        <section className="content-card">
          <div className="section-header">
            <h2>Resource Inventory ({resources.length})</h2>
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search resources..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResources.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.resource_type}</td>
                    <td>{item.quantity}</td>
                    <td>{item.location}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>
                      <div className="action-group">
                        <button className="icon-btn" title="Edit" onClick={() => openResourceModal(item)}>
                          <Edit size={16} />
                        </button>
                        <button className="icon-btn danger-icon" title="Delete" onClick={() => deleteResource(item)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredResources.length === 0 && (
              <div className="empty-state">
                <Package size={35} />
                <h3>No resources found</h3>
                <p>Add your first emergency resource.</p>
              </div>
            )}
          </div>
        </section>
      </>
    );
  }

  function renderShelters() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">SHELTER OPERATIONS</p>
            <h1>Shelter Management</h1>
            <p>Manage evacuation shelters and available capacity.</p>
          </div>
          <button className="primary-btn" onClick={() => openShelterModal()}>
            <Plus size={18} /> Add Shelter
          </button>
        </div>

        <div className="stats-grid">
          <StatCard title="Total Shelters" value={shelters.length} icon={Building2} color="blue" subtitle="Registered locations" />
          <StatCard title="Available Shelters" value={availableShelters.length} icon={Home} color="green" subtitle="With free capacity" />
          <StatCard title="Total Capacity" value={shelters.reduce((s, x) => s + Number(x.capacity || 0), 0)} icon={Users} color="orange" subtitle="Total beds" />
          <StatCard title="Occupied Beds" value={shelters.reduce((s, x) => s + Number(x.occupied || 0), 0)} icon={Activity} color="red" subtitle="Currently occupied" />
        </div>

        <section className="content-card">
          <div className="section-header">
            <h2>Registered Shelters</h2>
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search shelters..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Shelter</th>
                  <th>Location</th>
                  <th>Capacity</th>
                  <th>Occupied</th>
                  <th>Available Beds</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShelters.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.location}</td>
                    <td>{item.capacity}</td>
                    <td>{item.occupied}</td>
                    <td>{Number(item.capacity || 0) - Number(item.occupied || 0)}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>
                      <div className="action-group">
                        <button className="icon-btn" onClick={() => openShelterModal(item)}>
                          <Edit size={16} />
                        </button>
                        <button className="icon-btn danger-icon" onClick={() => deleteShelter(item)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredShelters.length === 0 && (
              <div className="empty-state">
                <Building2 size={35} />
                <h3>No shelters found</h3>
                <p>Add a shelter to begin tracking capacity.</p>
              </div>
            )}
          </div>
        </section>
      </>
    );
  }

  function renderTeams() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">FIELD OPERATIONS</p>
            <h1>Rescue Teams</h1>
            <p>View registered rescue and response teams.</p>
          </div>
          <button className="primary-btn" onClick={() => {
            setResourceForm({
              name: "",
              resource_type: "Rescue Team",
              quantity: 1,
              location: "",
              status: "Available"
            });
            setEditingItem(null);
            setModal("resource");
          }}>
            <Plus size={18} /> Add Team
          </button>
        </div>

        <div className="team-grid">
          {rescueTeams.map(team => (
            <div className="team-card" key={team.id}>
              <div className="team-icon"><Users size={25} /></div>
              <h3>{team.name}</h3>
              <p><MapPin size={15} /> {team.location || "Location not specified"}</p>
              <div className="team-meta">
                <span>Units: <strong>{team.quantity}</strong></span>
                <StatusBadge status={team.status} />
              </div>
              <div className="action-group">
                <button className="secondary-btn" onClick={() => openResourceModal(team)}>
                  <Edit size={15} /> Edit
                </button>
                <button className="secondary-btn danger-text" onClick={() => deleteResource(team)}>
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {rescueTeams.length === 0 && (
          <div className="content-card empty-state">
            <Users size={35} />
            <h3>No rescue teams registered</h3>
            <p>Add a team to your resource inventory using the button above.</p>
          </div>
        )}
      </>
    );
  }

  function renderMap() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">SITUATIONAL AWARENESS</p>
            <h1>Disaster Map</h1>
            <p>Incident overview for the VITALIS demonstration scenario.</p>
          </div>
          <span className="simulation-tag">SIMULATED SCENARIO</span>
        </div>

        <section className="content-card">
          <div className="section-header">
            <div>
              <h2>Jaipur Response Overview</h2>
              <p>Illustrative locations, not live GPS coordinates.</p>
            </div>
            <MapPin size={22} />
          </div>

          <div className="map-placeholder">
            <div className="map-grid-lines"></div>
            <div className="map-label map-label-one">JAIPUR</div>
            <div className="map-label map-label-two">C-SCHEME</div>
            <div className="map-label map-label-three">MI ROAD</div>
            <div className="map-marker marker-one"><AlertTriangle size={18} /></div>
            <div className="map-marker marker-two"><Ambulance size={18} /></div>
            <div className="map-marker marker-three"><Building2 size={18} /></div>
            <div className="map-marker marker-four"><Droplets size={18} /></div>
            <div className="map-center-label">VITALIS RESPONSE ZONE</div>
          </div>

          <div className="map-legend">
            <span><i className="legend-dot red-dot"></i> Emergency</span>
            <span><i className="legend-dot blue-dot"></i> Response unit</span>
            <span><i className="legend-dot green-dot"></i> Shelter</span>
            <span><i className="legend-dot orange-dot"></i> Supply point</span>
          </div>
        </section>

        <section className="content-card">
          <h2>Reported Incidents</h2>
          {emergencies.length === 0 ? (
            <p className="muted-text">No incident records available.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Incident</th><th>Location</th><th>Type</th><th>Status</th></tr></thead>
                <tbody>
                  {emergencies.map(item => (
                    <tr key={item.id}>
                      <td>#{item.id} - {item.name}</td>
                      <td>{item.location}</td>
                      <td>{item.emergency_type}</td>
                      <td><StatusBadge status={item.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </>
    );
  }

  function renderRisk() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">EARLY WARNING</p>
            <h1>Risk Monitoring</h1>
            <p>Illustrative risk indicators for the hackathon scenario.</p>
          </div>
          <span className="simulation-tag">DEMO DATA</span>
        </div>

        <div className="risk-banner">
          <div className="risk-banner-icon"><ShieldAlert size={30} /></div>
          <div>
            <h2>Scenario-based Risk Assessment</h2>
            <p>These indicators are simulated for demonstration and are not live sensor or weather readings.</p>
          </div>
        </div>

        <div className="risk-grid">
          <div className="risk-card">
            <Droplets size={25} />
            <h3>Flood Risk</h3>
            <strong className="risk-high">HIGH</strong>
            <p>Simulated heavy rainfall scenario.</p>
          </div>
          <div className="risk-card">
            <Activity size={25} />
            <h3>Infrastructure</h3>
            <strong className="risk-medium">MODERATE</strong>
            <p>Illustrative infrastructure risk indicator.</p>
          </div>
          <div className="risk-card">
            <Users size={25} />
            <h3>Population Impact</h3>
            <strong className="risk-medium">MODERATE</strong>
            <p>Based on the fictional response scenario.</p>
          </div>
          <div className="risk-card">
            <Truck size={25} />
            <h3>Response Readiness</h3>
            <strong className="risk-low">MONITOR</strong>
            <p>Based on registered resource availability.</p>
          </div>
        </div>
      </>
    );
  }

  function renderRoutes() {
    const openCases = activeEmergencies;
    const available = availableResources;

    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">RESPONSE COORDINATION</p>
            <h1>Route Optimization</h1>
            <p>Review active incidents and available response inventory.</p>
          </div>
          <span className="simulation-tag">PLANNING VIEW</span>
        </div>

        <div className="stats-grid">
          <StatCard title="Active Incidents" value={openCases.length} icon={AlertTriangle} color="red" subtitle="Require attention" />
          <StatCard title="Available Units" value={available.length} icon={Truck} color="blue" subtitle="Available resource records" />
        </div>

        <section className="content-card">
          <h2>Incident Allocation Overview</h2>
          {openCases.length === 0 ? (
            <div className="empty-state">
              <Route size={35} />
              <h3>No active incidents</h3>
              <p>New pending or in-progress emergencies will appear here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Incident</th><th>Location</th><th>Emergency</th><th>Priority</th><th>Available Inventory</th></tr>
                </thead>
                <tbody>
                  {openCases.map(item => (
                    <tr key={item.id}>
                      <td>#{item.id} {item.name}</td>
                      <td>{item.location}</td>
                      <td>{item.emergency_type}</td>
                      <td>{item.severity}</td>
                      <td>{available.length} resource records</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="info-note">
            <Navigation size={17} />
            Automated GPS routing and live traffic optimization are not connected yet. This page is an allocation planning view.
          </div>
        </section>

        <section className="content-card">
          <h2>Available Response Resources</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Resource</th><th>Type</th><th>Quantity</th><th>Location</th></tr></thead>
              <tbody>
                {available.map(item => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.resource_type}</td>
                    <td>{item.quantity}</td>
                    <td>{item.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  function renderNotifications() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">SYSTEM ACTIVITY</p>
            <h1>Notifications</h1>
            <p>Recent emergency activity from the backend.</p>
          </div>
          <Bell size={24} />
        </div>

        <section className="content-card">
          <h2>Incident Activity</h2>
          {emergencies.length === 0 ? (
            <div className="empty-state">
              <Bell size={35} />
              <h3>No notifications</h3>
              <p>System activity will appear here.</p>
            </div>
          ) : (
            <div className="notification-list">
              {emergencies.map(item => (
                <div className="notification-item" key={item.id}>
                  <div className="notification-icon"><AlertTriangle size={19} /></div>
                  <div className="notification-content">
                    <strong>{item.emergency_type} emergency reported</strong>
                    <p>{item.name} · {item.location}</p>
                    <small>{formatDate(item.created_at)}</small>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </>
    );
  }

  function renderSettings() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">CONFIGURATION</p>
            <h1>Settings</h1>
            <p>VITALIS application and connection information.</p>
          </div>
          <Settings size={24} />
        </div>

        <section className="content-card settings-card">
          <h2>System Configuration</h2>
          <div className="settings-row">
            <span>Application</span><strong>VITALIS Disaster Response</strong>
          </div>
          <div className="settings-row">
            <span>Backend API</span><strong>{API}</strong>
          </div>
          <div className="settings-row">
            <span>Database</span><strong>SQLite</strong>
          </div>
          <div className="settings-row">
            <span>Data refresh interval</span><strong>15 seconds</strong>
          </div>
          <div className="settings-row">
            <span>Authentication</span><StatusBadge status="Not Implemented" />
          </div>
          <div className="info-note">
            <ShieldAlert size={17} />
            This is a hackathon demonstration. Authentication, user roles and production security still need implementation.
          </div>
          <button className="secondary-btn" onClick={() => loadData()}>
            <RefreshCw size={16} /> Test Backend Connection
          </button>
        </section>
      </>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "Dashboard": return renderDashboard();
      case "Emergency Requests": return renderEmergencies();
      case "Resources": return renderResources();
      case "Shelter Management": return renderShelters();
      case "Rescue Teams": return renderTeams();
      case "Disaster Map": return renderMap();
      case "Risk Monitoring": return renderRisk();
      case "Route Optimization": return renderRoutes();
      case "Notifications": return renderNotifications();
      case "Settings": return renderSettings();
      default: return renderDashboard();
    }
  }

  return (
    <div className="vitalis-app">
      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-logo"><Siren size={25} /></div>
          <div>
            <h2>VITALIS</h2>
            <span>DISASTER RESPONSE</span>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
                onClick={() => {
                  setActivePage(item.name);
                  setSearch("");
                  setMobileMenu(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                {item.name === "Emergency Requests" && activeEmergencies.length > 0 && (
                  <span className="nav-count">{activeEmergencies.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="online-indicator"></div>
          <div><strong>System Online</strong><small>VITALIS Control Center</small></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-menu-btn" onClick={() => setMobileMenu(!mobileMenu)}>
              <Menu size={21} />
            </button>
            <div>
              <span className="breadcrumb">VITALIS / </span>
              <strong>{activePage}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <span className="live-indicator"><i></i> LIVE SYNC</span>
            <button className="icon-btn" title="Refresh data" onClick={() => loadData()}>
              <RefreshCw size={18} />
            </button>
            <div className="profile-avatar">V</div>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="error-banner">
              <AlertTriangle size={18} />
              <span>Backend connection issue: {error}</span>
              <button onClick={() => loadData()}><RefreshCw size={15} /> Retry</button>
            </div>
          )}

          {loading ? (
            <div className="loading-state">
              <RefreshCw size={28} className="loading-spin" />
              <p>Loading VITALIS data...</p>
            </div>
          ) : renderPage()}
        </div>

        <footer className="app-footer">
          <span>© 2026 VITALIS · AI Disaster Response Platform</span>
          <span>Predict Risks. Optimize Resources. Save Lives.</span>
        </footer>
      </main>

      {notice && (
        <div className="toast-message">
          <CheckCircle size={18} /> {notice}
        </div>
      )}

      {modal === "emergency" && (
        <Modal title="Create Emergency SOS" onClose={() => setModal("")}>
          <form className="vitalis-form" onSubmit={handleEmergencySubmit}>
            <Field label="Full Name">
              <input required value={emergencyForm.name} onChange={e => setEmergencyForm({ ...emergencyForm, name: e.target.value })} placeholder="Enter name" />
            </Field>
            <Field label="Phone Number">
              <input required value={emergencyForm.phone} onChange={e => setEmergencyForm({ ...emergencyForm, phone: e.target.value })} placeholder="Enter phone number" />
            </Field>
            <Field label="Emergency Type">
              <select value={emergencyForm.emergency_type} onChange={e => setEmergencyForm({ ...emergencyForm, emergency_type: e.target.value })}>
                <option>Medical</option><option>Fire</option><option>Flood</option><option>Accident</option><option>Rescue</option><option>Other</option>
              </select>
            </Field>
            <Field label="Severity">
              <select value={emergencyForm.severity} onChange={e => setEmergencyForm({ ...emergencyForm, severity: e.target.value })}>
                <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
              </select>
            </Field>
            <Field label="Location">
              <input required value={emergencyForm.location} onChange={e => setEmergencyForm({ ...emergencyForm, location: e.target.value })} placeholder="Enter incident location" />
            </Field>
            <Field label="Description">
              <textarea value={emergencyForm.description} onChange={e => setEmergencyForm({ ...emergencyForm, description: e.target.value })} placeholder="Describe the emergency" rows="3" />
            </Field>
            <div className="modal-actions">
              <button type="button" className="secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="primary-btn"><Send size={16} /> Submit SOS</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "resource" && (
        <Modal title={editingItem ? "Edit Resource" : "Add Resource"} onClose={() => { setModal(""); setEditingItem(null); }}>
          <form className="vitalis-form" onSubmit={saveResource}>
            <Field label="Resource Name">
              <input required value={resourceForm.name} onChange={e => setResourceForm({ ...resourceForm, name: e.target.value })} placeholder="e.g. Ambulance Unit 01" />
            </Field>
            <Field label="Resource Type">
              <select value={resourceForm.resource_type} onChange={e => setResourceForm({ ...resourceForm, resource_type: e.target.value })}>
                <option>Ambulance</option><option>Rescue Team</option><option>Medical Kit</option><option>Food</option><option>Water</option><option>Boat</option><option>Fire Truck</option><option>Other</option>
              </select>
            </Field>
            <Field label="Quantity">
              <input type="number" min="0" required value={resourceForm.quantity} onChange={e => setResourceForm({ ...resourceForm, quantity: e.target.value })} />
            </Field>
            <Field label="Location">
              <input required value={resourceForm.location} onChange={e => setResourceForm({ ...resourceForm, location: e.target.value })} placeholder="Enter location" />
            </Field>
            <Field label="Status">
              <select value={resourceForm.status} onChange={e => setResourceForm({ ...resourceForm, status: e.target.value })}>
                <option>Available</option><option>In Use</option><option>Unavailable</option><option>Maintenance</option>
              </select>
            </Field>
            <div className="modal-actions">
              <button type="button" className="secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="primary-btn"><Save size={16} /> Save Resource</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "shelter" && (
        <Modal title={editingItem ? "Edit Shelter" : "Add Shelter"} onClose={() => { setModal(""); setEditingItem(null); }}>
          <form className="vitalis-form" onSubmit={saveShelter}>
            <Field label="Shelter Name">
              <input required value={shelterForm.name} onChange={e => setShelterForm({ ...shelterForm, name: e.target.value })} placeholder="Enter shelter name" />
            </Field>
            <Field label="Location">
              <input required value={shelterForm.location} onChange={e => setShelterForm({ ...shelterForm, location: e.target.value })} placeholder="Enter location" />
            </Field>
            <Field label="Total Capacity">
              <input type="number" min="1" required value={shelterForm.capacity} onChange={e => setShelterForm({ ...shelterForm, capacity: e.target.value })} />
            </Field>
            <Field label="Occupied Beds">
              <input type="number" min="0" required value={shelterForm.occupied} onChange={e => setShelterForm({ ...shelterForm, occupied: e.target.value })} />
            </Field>
            <Field label="Status">
              <select value={shelterForm.status} onChange={e => setShelterForm({ ...shelterForm, status: e.target.value })}>
                <option>Available</option><option>Full</option><option>Unavailable</option>
              </select>
            </Field>
            <div className="modal-actions">
              <button type="button" className="secondary-btn" onClick={() => setModal("")}>Cancel</button>
              <button type="submit" className="primary-btn"><Save size={16} /> Save Shelter</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
