'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  BarChart3,
  Database,
  Settings,
  TrendingUp,
  Users,
  DollarSign,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Code,
  X,
  DatabaseZap,
  Calendar,
  ChevronDown,
  Play,
  Terminal,
  Copy,
  Check
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line
} from 'recharts';
import styles from './dashboard.module.css';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [inspectQuery, setInspectQuery] = useState(null);

  // Debug Logging State
  const [logs, setLogs] = useState([]);
  const [copied, setCopied] = useState(false);

  const addLog = (type, message, details = null) => {
    const timestamp = new Date().toLocaleTimeString();
    const newLog = { timestamp, type, message, details };
    setLogs(prev => [newLog, ...prev].slice(0, 50));

    // Also print to Chrome Console
    const color = type === 'error' ? '#fa5252' : type === 'success' ? '#3ecf8e' : '#9ca3af';
    console.log(`%c[${timestamp}] ${type.toUpperCase()}: ${message}`, `color: ${color}; font-weight: bold`, details || '');
  };

  // Data Source State
  const [dbConn, setDbConn] = useState('');
  const [connStatus, setConnStatus] = useState('unknown'); // unknown, testing, online, offline
  const [connMessage, setConnMessage] = useState('');

  // Explorer State
  const [explorerTab, setExplorerTab] = useState('config');
  const [selectedTable, setSelectedTable] = useState('');
  const [columns, setColumns] = useState([]);
  const [xAxis, setXAxis] = useState('');
  const [yAxis, setYAxis] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [explorerData, setExplorerData] = useState(null);
  const [exploring, setExploring] = useState(false);

  useEffect(() => {
    const savedConn = localStorage.getItem('bi_db_conn');
    if (savedConn) {
      setDbConn(savedConn);
      testConnection(savedConn);
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    addLog('info', 'Refreshing dashboard data...');
    setLoading(true);
    try {
      const res = await fetch('/api/data');
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to fetch dashboard data');

      setData(json);
      addLog('success', 'Dashboard data loaded successfully', { tables: json.tables?.length });
      if (json.tables?.length > 0 && !selectedTable) {
        handleTableSelect(json.tables[0]);
      }
    } catch (err) {
      addLog('error', 'Dashboard Fetch Error', err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async (connStr) => {
    const target = connStr || dbConn;
    if (!target) return;

    addLog('info', 'Testing database connection...', target.replace(/:\/\/.*@/, '://****:****@'));
    setConnStatus('testing');
    try {
      const res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionString: target })
      });
      const json = await res.json();

      if (json.success) {
        setConnStatus('online');
        setConnMessage('Successfully connected to Postgres');
        addLog('success', 'Database connection verified', json.timestamp);
        localStorage.setItem('bi_db_conn', target);
      } else {
        setConnStatus('offline');
        setConnMessage(json.message || 'Connection failed');
        addLog('error', 'Connection Test Failed', {
          message: json.message,
          suggestion: json.suggestion
        });
      }
    } catch (err) {
      setConnStatus('offline');
      setConnMessage('Network error while testing connection');
      addLog('error', 'API Request Failed', err.message);
    }
  };

  const handleTableSelect = async (table) => {
    addLog('info', `Fetching schema for table: ${table}`);
    setSelectedTable(table);
    try {
      const res = await fetch(`/api/schema?table=${table}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);

      setColumns(json.columns || []);
      addLog('success', `Found ${json.columns?.length || 0} columns for ${table}`);
      if (json.columns?.length > 0) {
        setXAxis(json.columns[0].column_name);
        setYAxis(json.columns.find(c => c.data_type.includes('int') || c.data_type.includes('numeric'))?.column_name || json.columns[0].column_name);
      }
    } catch (err) {
      addLog('error', 'Schema Fetch Error', err.message);
      console.error(err);
    }
  };

  const handleExplore = async () => {
    addLog('info', 'Generating visualization...', { table: selectedTable, x: xAxis, y: yAxis });
    setExploring(true);
    try {
      const res = await fetch('/api/explore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: selectedTable, xAxis, yAxis, startDate, endDate })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Exploration failed');

      setExplorerData(json);
      setExplorerTab('viz');
      addLog('success', 'Visualization generated', { rows: json.data?.length });
    } catch (err) {
      addLog('error', 'Analysis Error', err.message);
      console.error(err);
    } finally {
      setExploring(false);
    }
  };

  const copyLogs = () => {
    const logText = logs.map(l => `[${l.timestamp}] ${l.type.toUpperCase()}: ${l.message} ${l.details ? JSON.stringify(l.details) : ''}`).join('\n');
    navigator.clipboard.writeText(logText);
    setLogs(prev => [...prev, { timestamp: new Date().toLocaleTimeString(), type: 'info', message: 'Logs copied to clipboard' }]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePortSwap = () => {
    const newConn = dbConn.replace(':5432/', ':6543/');
    setDbConn(newConn);
    addLog('info', 'Switched to Port 6543 (Supabase Pooler)');
  };

  const handleInspect = (title, sql, source) => {
    setInspectQuery({ title, sql, source });
  };

  return (
    <div className={styles.container}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>K</div>
          <span>Kiran BI</span>
        </div>

        <nav className={styles.nav}>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={styles.navItem + (activeTab === 'dashboard' ? ' ' + styles.active : '')}
          >
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={styles.navItem + (activeTab === 'analytics' ? ' ' + styles.active : '')}
          >
            <BarChart3 size={18} /> Data Explorer
          </button>
          <button
            onClick={() => setActiveTab('datasource')}
            className={styles.navItem + (activeTab === 'datasource' ? ' ' + styles.active : '')}
          >
            <Database size={18} /> Data Source
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={styles.navItem + (activeTab === 'settings' ? ' ' + styles.active : '')}
          >
            <Settings size={18} /> Settings
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1>{
              activeTab === 'analytics' ? 'Data Explorer' :
                activeTab === 'datasource' ? 'Data Source' :
                  activeTab.charAt(0).toUpperCase() + activeTab.slice(1)
            }</h1>
            <p className={styles.subtitle}>
              {activeTab === 'analytics' ? 'Configure axes and visualize your database tables' :
                activeTab === 'datasource' ? 'Configure and test your database connectivity' :
                  'Analyze and manage your data resources'}
            </p>
          </div>
          <button onClick={fetchData} className={styles.refreshBtn}>
            <RefreshCw size={14} className={loading ? styles.spin : ''} />
            Refresh
          </button>
        </header>

        {activeTab === 'dashboard' && (
          <>
            {/* Stats Grid */}
            <section className={styles.statsGrid}>
              <StatCard
                title="Total Revenue"
                value="Rs. 1,28,430"
                icon={<DollarSign size={18} />}
                trend="+12.5%"
                source="sales_data"
                onInspect={() => handleInspect('Total Revenue', 'SELECT SUM(amount) FROM sales_data WHERE status = \'completed\'', 'sales_data')}
              />
              <StatCard
                title="Active Users"
                value="12,543"
                icon={<Users size={18} />}
                trend="+8.2%"
                source="user_sessions"
                onInspect={() => handleInspect('Active Users', 'SELECT COUNT(DISTINCT user_id) FROM user_sessions WHERE last_seen > NOW() - INTERVAL \'30 days\'', 'user_sessions')}
              />
              <StatCard
                title="Conversion"
                value="3.2%"
                icon={<TrendingUp size={18} />}
                trend="+2.4%"
                source="funnel_metrics"
                onInspect={() => handleInspect('Conversion Rate', 'SELECT (conversions::float / visitors::float) * 100 FROM funnel_metrics', 'funnel_metrics')}
              />
              <StatCard
                title="DB Status"
                value={connStatus === 'online' ? 'Online' : 'Loading...'}
                icon={<Activity size={18} />}
                trend={connStatus === 'online' ? 'Stable' : 'Connecting'}
                source="system"
                onInspect={() => handleInspect('Database Connectivity', 'SELECT current_database(), current_user, inet_server_addr()', 'PostgreSQL')}
              />
            </section>

            {/* Charts Section */}
            <section className={styles.chartsGrid}>
              <div className={`${styles.chartWrapper} supabase-card`}>
                <div className={styles.chartHeader}>
                  <h3>Revenue Growth (Rs.)</h3>
                  <button
                    className={styles.inspectBtn}
                    onClick={() => handleInspect('Revenue Growth', 'SELECT date_trunc(\'month\', created_at) as name, SUM(amount) as value FROM revenue GROUP BY 1 ORDER BY 1', 'revenue')}
                  >
                    <Code size={16} />
                  </button>
                </div>
                <div className={styles.chartContainer}>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={data?.charts?.revenue || []} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2e2e2e" />
                      <XAxis dataKey="name" stroke="#666" axisLine={false} tickLine={false} fontSize={12} />
                      <YAxis stroke="#666" axisLine={false} tickLine={false} fontSize={12} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #2e2e2e', borderRadius: '4px' }}
                        itemStyle={{ color: '#ededed' }}
                        formatter={(v) => [`Rs. ${v}`, 'Revenue']}
                      />
                      <Area type="monotone" dataKey="value" stroke="#3ecf8e" fillOpacity={0.1} fill="#3ecf8e" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${styles.chartWrapper} supabase-card`}>
                <div className={styles.chartHeader}>
                  <h3>Usage Segment</h3>
                  <button
                    className={styles.inspectBtn}
                    onClick={() => handleInspect('Usage by Segment', 'SELECT segment as name, COUNT(*) as value FROM usage GROUP BY 1', 'usage')}
                  >
                    <Code size={16} />
                  </button>
                </div>
                <div className={styles.chartContainer}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data?.charts?.revenue || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2e2e2e" />
                      <XAxis dataKey="name" stroke="#666" axisLine={false} tickLine={false} fontSize={12} />
                      <YAxis stroke="#666" axisLine={false} tickLine={false} fontSize={12} tickFormatter={(v) => v} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #2e2e2e', borderRadius: '4px' }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      />
                      <Bar dataKey="value" radius={[2, 2, 0, 0]} fill="#3ecf8e" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Data Table Preview */}
            <section className={`${styles.tableWrapper} supabase-card`}>
              <h3>Database Tables</h3>
              <div className={styles.table}>
                <div className={styles.tableHead}>
                  <span>Table Name</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>
                {data?.tables?.map((table, i) => (
                  <div key={i} className={styles.tableRow}>
                    <span>{table}</span>
                    <span className={styles.badge}>Live</span>
                    <button onClick={() => handleInspect(`Table: ${table}`, `SELECT * FROM ${table} LIMIT 10`, table)} className={styles.viewBtn}>View Query</button>
                  </div>
                )) || <p className={styles.empty}>No tables found or loading...</p>}
              </div>
            </section>
          </>
        )}

        {activeTab === 'analytics' && (
          <section className={`${styles.explorerContainer} supabase-card`}>
            <div className={styles.explorerHeader}>
              <div className={styles.tabs}>
                <button onClick={() => setExplorerTab('config')} className={explorerTab === 'config' ? styles.activeTab : ''}>Configuration</button>
                <button onClick={() => setExplorerTab('viz')} className={explorerTab === 'viz' ? styles.activeTab : ''} disabled={!explorerData}>Visualization</button>
              </div>
            </div>

            <div className={styles.explorerBody}>
              {explorerTab === 'config' ? (
                <div className={styles.configForm}>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Select Table</label>
                      <select value={selectedTable} onChange={(e) => handleTableSelect(e.target.value)}>
                        {data?.tables?.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>X-Axis (Dimension)</label>
                      <select value={xAxis} onChange={(e) => setXAxis(e.target.value)}>
                        {columns.map(c => <option key={c.column_name} value={c.column_name}>{c.column_name} ({c.data_type})</option>)}
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Y-Axis (Measure)</label>
                      <select value={yAxis} onChange={(e) => setYAxis(e.target.value)}>
                        {columns.map(c => <option key={c.column_name} value={c.column_name}>{c.column_name} ({c.data_type})</option>)}
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Start Timestamp</label>
                      <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </div>
                    <div className={styles.formGroup}>
                      <label>End Timestamp</label>
                      <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </div>
                  </div>

                  <button onClick={handleExplore} className={styles.exploreBtn} disabled={exploring || !selectedTable}>
                    {exploring ? 'Analyzing...' : 'Generate Visualization'}
                    <Play size={16} fill="currentColor" />
                  </button>
                </div>
              ) : (
                <div className={styles.vizArea}>
                  <div className={styles.vizHeader}>
                    <h3>{yAxis} by {xAxis} in {selectedTable}</h3>
                    <button className={styles.inspectBtn} onClick={() => handleInspect('Explorer Query', explorerData?.sql, selectedTable)}>
                      <Code size={16} />
                    </button>
                  </div>
                  <div className={styles.chartContainer}>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={explorerData?.data || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2e2e2e" />
                        <XAxis dataKey="name" stroke="#666" fontSize={12} />
                        <YAxis stroke="#666" fontSize={12} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #2e2e2e', borderRadius: '4px' }}
                          itemStyle={{ color: '#ededed' }}
                        />
                        <Line type="monotone" dataKey="value" stroke="#3ecf8e" strokeWidth={3} dot={{ fill: '#3ecf8e', r: 4 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {explorerData?.data?.length === 0 && (
                    <p className={styles.empty}>No data points found for this selection and date range.</p>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'datasource' && (
          <section className={`${styles.explorerContainer} supabase-card`}>
            <div className={styles.explorerBody}>
              <div className={styles.configForm}>
                <div className={styles.formGroup}>
                  <label>PostgreSQL Connection String</label>
                  <input
                    type="text"
                    placeholder="postgresql://user:pass@host:port/db"
                    value={dbConn}
                    onChange={(e) => setDbConn(e.target.value)}
                  />
                  {dbConn.includes('supabase.co') && dbConn.includes(':5432/') && (
                    <button onClick={handlePortSwap} className={styles.portSwapBtn}>
                      <Activity size={12} /> Switch to Port 6543 (Recommended)
                    </button>
                  )}
                  <p className={styles.hint}>Sensitive credentials are stored locally in your browser.</p>
                </div>

                <div className={styles.statusDisplay}>
                  <div className={`${styles.statusDot} ${styles[connStatus]}`} />
                  <span className={styles.statusText}>
                    {connStatus === 'unknown' ? 'Not Tested' :
                      connStatus === 'testing' ? 'Testing Connection...' :
                        connStatus === 'online' ? 'Connected (Live)' : 'Connection Failed'}
                  </span>
                </div>

                {connMessage && <p className={`${styles.message} ${connStatus === 'online' ? styles.success : styles.error}`}>{connMessage}</p>}

                <div className={styles.btnRow}>
                  <button
                    onClick={() => testConnection()}
                    className={styles.exploreBtn}
                    disabled={connStatus === 'testing' || !dbConn}
                  >
                    {connStatus === 'testing' ? 'Pinging...' : 'Connect & Ping'}
                    <DatabaseZap size={16} />
                  </button>

                  <button
                    onClick={copyLogs}
                    className={styles.refreshBtn}
                    title="Copy logs for debugging"
                  >
                    {copied ? <Check size={16} color="#3ecf8e" /> : <Copy size={16} />}
                    {copied ? 'Copied!' : 'Copy Debug Logs'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'settings' && (
          <section className={`${styles.emptyState} supabase-card`}>
            <div className={styles.emptyContent}>
              <div className={styles.emptyIcon}>
                <Settings size={32} />
              </div>
              <h3>Settings</h3>
              <p>Global application settings and user preferences will be available here.</p>
            </div>
          </section>
        )}
      </main>

      {/* Query Inspector Modal */}
      <AnimatePresence>
        {inspectQuery && (
          <motion.div
            className={styles.queryModalOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectQuery(null)}
          >
            <motion.div
              className={styles.queryModal}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <button className={styles.closeBtn} onClick={() => setInspectQuery(null)}>
                <X size={20} />
              </button>
              <h2 className={styles.queryTitle}>{inspectQuery.title}</h2>
              <span className={styles.sourceTag}>Source: {inspectQuery.source}</span>
              <div className={styles.queryCode}>
                <code>{inspectQuery.sql}</code>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, icon, trend, source, onInspect }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${styles.statCard} supabase-card`}
    >
      <div className={styles.statHeader}>
        <div className={styles.statIcon}>{icon}</div>
        <button className={styles.inspectBtn} onClick={onInspect}>
          <Code size={14} />
        </button>
      </div>
      <div className={styles.statBody}>
        <div className={styles.statTitle}>
          {title}
          <span className={styles.sourceTag}>{source}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <h2 className={styles.statValue}>{value}</h2>
          <span className={trend.startsWith('+') ? styles.trendUp : styles.trendNeutral}>
            {trend} {trend.startsWith('+') && <ArrowUpRight size={12} />}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
