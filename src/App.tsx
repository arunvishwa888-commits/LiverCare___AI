import { useMemo, useState } from 'react';

const navItems = [
  { icon: '🏠', label: 'Dashboard' },
  { icon: '🧬', label: 'My Health' },
  { icon: '🧪', label: 'Lab Reports' },
  { icon: '🥗', label: 'Nutrition' },
  { icon: '🏋️', label: 'Workouts' },
  { icon: '🎮', label: 'Game Center' },
  { icon: '🎙️', label: 'LiverCare Voice' },
  { icon: '📈', label: 'Progress' },
  { icon: '🤖', label: 'AI Assistant' },
  { icon: '📅', label: 'Daily Routine' },
  { icon: '👨‍⚕️', label: 'Doctor' },
  { icon: '⚙️', label: 'Settings' },
];

const onboardingSteps = [
  {
    title: 'Personal Profile',
    fields: ['Name', 'Age', 'Gender', 'Height', 'Weight', 'BMI'],
  },
  {
    title: 'Medical Profile',
    fields: [
      'Existing liver condition',
      'Diabetes',
      'Blood pressure',
      'Cholesterol',
      'Family history',
      'Current medications',
      'Allergies',
      'Previous diagnosis',
    ],
  },
  {
    title: 'Lifestyle',
    fields: ['Alcohol consumption', 'Smoking', 'Sleep', 'Water intake', 'Activity level', 'Stress'],
  },
  {
    title: 'Food',
    fields: ['Vegetarian / Non-vegetarian', 'South Indian / Indian / Other', 'Food allergies', 'Food preferences', 'Typical meals'],
  },
  {
    title: 'Fitness',
    fields: ['Beginner / Intermediate / Advanced', 'Gym available?', 'Home workout?', 'Equipment', 'Available workout time'],
  },
  {
    title: 'Previous Reports',
    fields: ['Upload PDF', 'Upload Image', 'Scan with Camera', 'Enter Manually'],
  },
];

const scoreCards = [
  { title: 'Nutrition', value: 86, label: 'Good', accent: 'emerald' },
  { title: 'Exercise', value: 74, label: 'Improving', accent: 'cyan' },
  { title: 'Hydration', value: 88, label: 'Excellent', accent: 'teal' },
  { title: 'Sleep', value: 69, label: 'Needs attention', accent: 'amber' },
  { title: 'Medication', value: 94, label: 'Excellent', accent: 'green' },
];

const gameModes = [
  { title: 'LiverFood Crush', subtitle: 'Match 3 vegetable tiles', icon: '🥦' },
  { title: 'Liver Match-3', subtitle: 'Learn healthy food categories', icon: '🍎' },
  { title: 'Smart Grocery Challenge', subtitle: 'Choose the better label', icon: '🛒' },
  { title: 'LiverFit Adventure', subtitle: 'Complete hydration and movement missions', icon: '🚶' },
];

function App() {
  const [stage, setStage] = useState<'login' | 'onboarding' | 'app'>('login');
  const [currentPage, setCurrentPage] = useState('Dashboard');
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [healthInsightOpen, setHealthInsightOpen] = useState(false);

  const activeStep = onboardingSteps[onboardingStep];

  const pageTitle = useMemo(() => {
    if (currentPage === 'Lab Reports') return 'Medical Reports';
    if (currentPage === 'Nutrition') return 'Personalized Nutrition';
    if (currentPage === 'Workouts') return 'Workout Center';
    if (currentPage === 'Game Center') return 'LiverCare Game Center';
    if (currentPage === 'AI Assistant') return 'LiverCare AI Assistant';
    if (currentPage === 'Doctor') return 'Doctor Dashboard';
    if (currentPage === 'Progress') return 'Patient Progress';
    if (currentPage === 'Daily Routine') return 'Daily Routine';
    if (currentPage === 'LiverCare Voice') return 'LiverCare Voice';
    return 'Dashboard';
  }, [currentPage]);

  function renderPageContent() {
    switch (currentPage) {
      case 'Lab Reports':
        return (
          <section className="page-section">
            <div className="panel-header glass-panel large-panel">
              <div>
                <p className="eyebrow">Medical Reports</p>
                <h2>Lab Reports & AI summaries</h2>
              </div>
              <div className="button-row">
                <button className="ghost-button">+ Upload Report</button>
                <button className="ghost-button">📷 Scan Report</button>
                <button className="ghost-button">✍ Enter Manually</button>
              </div>
            </div>
            <div className="report-grid">
              <div className="glass-panel report-card">
                <div className="report-head">
                  <div>
                    <p className="eyebrow">Liver Function Test — July 2026</p>
                    <h3>Analyzed</h3>
                  </div>
                  <span className="status-pill success">🟢 Analyzed</span>
                </div>
                <div className="report-table">
                  <div className="report-row header">
                    <span>Test</span>
                    <span>Current</span>
                    <span>Previous</span>
                    <span>Trend</span>
                  </div>
                  <div className="report-row">
                    <span>ALT</span>
                    <span>55</span>
                    <span>72</span>
                    <span className="positive">↓ Improving</span>
                  </div>
                  <div className="report-row">
                    <span>AST</span>
                    <span>48</span>
                    <span>60</span>
                    <span className="positive">↓ Improving</span>
                  </div>
                  <div className="report-row">
                    <span>Bilirubin</span>
                    <span>0.8</span>
                    <span>1.2</span>
                    <span className="positive">↓</span>
                  </div>
                </div>
                <p className="report-note">
                  AI-generated interpretations are educational and should be reviewed with your healthcare professional.
                </p>
              </div>
            </div>
          </section>
        );
      case 'Nutrition':
        return (
          <section className="page-section">
            <div className="panel-header glass-panel large-panel">
              <div>
                <p className="eyebrow">Your Personalized Nutrition Plan</p>
                <h2>Today's Nutrition Score: 86 / 100</h2>
              </div>
              <button className="primary-button">Generate New Plan</button>
            </div>
            <div className="plan-grid">
              {['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map((slot) => (
                <div key={slot} className="glass-panel plan-card">
                  <div className="pill">{slot}</div>
                  <div className="meal-visual">🥗</div>
                  <h3>{slot} Bowl</h3>
                  <p>Balanced vegetables, protein, and healthy fats.</p>
                  <div className="meal-meta">
                    <span>420 cal</span>
                    <span>22g protein</span>
                    <span>fiber rich</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      case 'Workouts':
        return (
          <section className="page-section">
            <div className="panel-header glass-panel large-panel">
              <div>
                <p className="eyebrow">Workout Center</p>
                <h2>Build strength for liver health.</h2>
              </div>
              <div className="button-row">
                <button className="ghost-button">Start Gym Workout</button>
                <button className="ghost-button">Start Home Workout</button>
              </div>
            </div>
            <div className="grid-2">
              <div className="glass-panel workout-card">
                <p className="pill">🏋️ GYM PLAN</p>
                <h3>Today's Workout</h3>
                <ul>
                  <li>Warm-up — 5 min</li>
                  <li>Cardio — 15 min</li>
                  <li>Strength — 20 min</li>
                  <li>Cool-down — 5 min</li>
                </ul>
              </div>
              <div className="glass-panel workout-card">
                <p className="pill">🏠 HOME PLAN</p>
                <h3>20-Minute Home Workout</h3>
                <ul>
                  <li>Walking</li>
                  <li>Mobility</li>
                  <li>Bodyweight movements</li>
                  <li>Stretching</li>
                </ul>
              </div>
            </div>
            <div className="calendar-panel glass-panel">
              <p className="eyebrow">Weekly completion</p>
              <div className="calendar-row">Mon Tue Wed Thu Fri Sat Sun</div>
              <div className="calendar-status">● ● ● ● ○ ○ ○</div>
            </div>
          </section>
        );
      case 'Game Center':
        return (
          <section className="page-section">
            <div className="panel-header glass-panel large-panel">
              <div>
                <p className="eyebrow">LiverCare Game Center</p>
                <h2>Learn. Play. Build healthier habits.</h2>
              </div>
              <div className="status-pill info">Level 12 • 7,850 / 10,000 XP</div>
            </div>
            <div className="game-grid">
              {gameModes.map((mode) => (
                <div key={mode.title} className="glass-panel game-card">
                  <div className="game-icon">{mode.icon}</div>
                  <h3>{mode.title}</h3>
                  <p>{mode.subtitle}</p>
                  <button className="secondary-button">Play Now</button>
                </div>
              ))}
            </div>
          </section>
        );
      case 'AI Assistant':
        return (
          <section className="page-section ai-page">
            <div className="glass-panel large-panel ai-chat-panel">
              <div className="chat-header">
                <div>
                  <p className="eyebrow">LiverCare AI Assistant</p>
                  <h2>Ask your AI health expert anything.</h2>
                </div>
                <div className="pill">Voice input</div>
              </div>
              <div className="chat-bubble user">Explain my latest report.</div>
              <div className="chat-bubble ai">
                Your latest report has been analyzed. I can explain the values and compare them with previous results.
              </div>
              <div className="suggestions-row">
                {['What does ALT mean?', "Give me today's workout", 'Can I eat this?'].map((item) => (
                  <button key={item} className="ghost-button small">{item}</button>
                ))}
              </div>
            </div>
          </section>
        );
      case 'Doctor':
        return (
          <section className="page-section">
            <div className="panel-header glass-panel large-panel">
              <div>
                <p className="eyebrow">Doctor Dashboard</p>
                <h2>Patient overview and AI-assisted summary.</h2>
              </div>
              <button className="primary-button">Review Summary</button>
            </div>
            <div className="doctor-grid">
              <div className="glass-panel doctor-card">
                <h3>Patient Profile</h3>
                <p>Name: Maya Rao</p>
                <p>Age: 34</p>
                <p>BMI: 24.3</p>
                <p>Risk: Moderate</p>
              </div>
              <div className="glass-panel doctor-card large-card">
                <h3>AI-Generated Patient Summary</h3>
                <p>
                  LiverCare AI observed improved hydration, stronger meal consistency, and emerging concern in sleep duration. Review medication adherence and historical lab changes.
                </p>
              </div>
            </div>
          </section>
        );
      case 'Progress':
        return (
          <section className="page-section progress-page">
            <div className="glass-panel large-panel progress-header">
              <div>
                <p className="eyebrow">Patient Progress</p>
                <h2>Trends for your liver health.</h2>
              </div>
              <button className="ghost-button">Export Report</button>
            </div>
            <div className="progress-grid">
              <div className="glass-panel metric-card">
                <h3>Weight Trend</h3>
                <p>72 → 69 kg</p>
              </div>
              <div className="glass-panel metric-card">
                <h3>Lab Trend</h3>
                <p>ALT and AST improving over 4 weeks.</p>
              </div>
              <div className="glass-panel metric-card">
                <h3>Nutrition</h3>
                <p>Meal consistency +12%</p>
              </div>
              <div className="glass-panel metric-card">
                <h3>Sleep</h3>
                <p>Average 6.8 hrs</p>
              </div>
            </div>
          </section>
        );
      case 'Daily Routine':
        return (
          <section className="page-section routine-page">
            <div className="glass-panel large-panel">
              <p className="eyebrow">Daily Routine</p>
              <h2>Smart schedule for your health goals.</h2>
            </div>
            <div className="timeline-panel glass-panel">
              {[
                ['6:00 AM', 'Wake + Hydrate'],
                ['7:00 AM', 'Breakfast'],
                ['9:00 AM', 'Morning Walk'],
                ['1:00 PM', 'Lunch'],
                ['6:00 PM', 'Workout'],
                ['10:30 PM', 'Sleep'],
              ].map(([time, label]) => (
                <div key={time} className="timeline-row">
                  <span>{time}</span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </section>
        );
      case 'LiverCare Voice':
        return (
          <section className="page-section voice-page">
            <div className="glass-panel large-panel voice-panel">
              <p className="eyebrow">🎙️ Talk to LiverCare AI</p>
              <h2>Ask me anything about your liver-health journey.</h2>
              <div className="voice-card">
                <div className="mic-pulse">🎤</div>
                <p>“How can I improve my latest liver score?”</p>
                <div className="voice-actions">
                  <button className="ghost-button">English</button>
                  <button className="ghost-button">தமிழ்</button>
                  <button className="ghost-button">हिन्दी</button>
                </div>
              </div>
            </div>
          </section>
        );
      default:
        return (
          <>
            <section className="panel-grid">
              <div className="glass-panel hero-card">
                <div className="hero-top">
                  <div>
                    <p className="eyebrow">Your Liver Health Score</p>
                    <h2>82 / 100</h2>
                    <p className="hero-note">Good</p>
                  </div>
                  <div className="progress-ring">
                    <span>82%</span>
                  </div>
                </div>
                <div className="hero-bottom">
                  <p>+6% improvement this month</p>
                  <button className="ghost-button">View Health Insights →</button>
                </div>
              </div>
              <div className="glass-panel insight-card">
                <div className="insight-head">
                  <div>
                    <p className="eyebrow">✨ AI Health Insights</p>
                    <h3>Health factors & recommended actions</h3>
                  </div>
                  <button className="secondary-button" onClick={() => setHealthInsightOpen((prev) => !prev)}>
                    Explain With AI
                  </button>
                </div>
                <div className="insight-grid">
                  <div>
                    <p className="label">Positive Factors</p>
                    <ul>
                      <li>✓ Regular walking</li>
                      <li>✓ Better hydration</li>
                      <li>✓ Improved meal consistency</li>
                    </ul>
                  </div>
                  <div>
                    <p className="label">Areas to Improve</p>
                    <ul>
                      <li>• Sleep duration</li>
                      <li>• Physical activity consistency</li>
                      <li>• Reduce frequent sugary drinks</li>
                    </ul>
                  </div>
                </div>
                {healthInsightOpen && (
                  <div className="glass-panel explanation-card">
                    <p>
                      AI suggests focusing on regular bedtime routines and balanced snacks to support liver recovery, while maintaining hydration and low-sugar meals.
                    </p>
                  </div>
                )}
              </div>
            </section>
            <section className="score-grid">
              {scoreCards.map((card) => (
                <div key={card.title} className={`glass-panel score-card accent-${card.accent}`}>
                  <p>{card.title}</p>
                  <h3>{card.value} / 100</h3>
                  <p>{card.label}</p>
                  <div className="mini-progress" style={{ width: `${card.value}%` }} />
                </div>
              ))}
            </section>
            <section className="dashboard-grid">
              <div className="glass-panel food-panel">
                <p className="eyebrow">📷 Scan Your Food</p>
                <h3>Detect ingredients and nutrition</h3>
                <div className="food-scan-card">
                  <div className="scan-glass">
                    <div className="food-list">🍚 Rice • 🥣 Sambar • 🥦 Vegetables</div>
                  </div>
                  <div className="nutrition-row">
                    <span>420 kcal</span>
                    <span>48g carbs</span>
                    <span>18g protein</span>
                    <span>12g fiber</span>
                  </div>
                </div>
                <div className="food-actions">
                  <button className="ghost-button">Add to Food Diary</button>
                  <button className="ghost-button">Ask AI</button>
                </div>
              </div>
              <div className="glass-panel companion-panel">
                <div className="companion-avatar">😊</div>
                <h3>Meet your LiverCare Buddy</h3>
                <p>Great job! You completed today's activity goal.</p>
                <div className="companion-meta">
                  <span>+100 XP</span>
                  <span>Accessory unlocked</span>
                </div>
              </div>
            </section>
          </>
        );
    }
  }

  if (stage === 'login') {
    return (
      <div className="auth-shell">
        <div className="auth-hero glass-panel">
          <div className="hero-badge">LiverCare AI</div>
          <h1>Your Intelligent Liver Health Companion</h1>
          <p>Understand. Learn. Play. Improve. Live Better.</p>
          <div className="health-pillars">
            <span>AI Monitoring</span>
            <span>Nutrition</span>
            <span>Fitness</span>
          </div>
        </div>
        <div className="auth-card glass-panel">
          <p className="eyebrow">Sign in to continue</p>
          <div className="auth-fields">
            <label>
              Email / Phone
              <input type="text" placeholder="you@example.com" />
            </label>
            <label>
              Password
              <input type="password" placeholder="••••••••" />
            </label>
          </div>
          <button className="primary-button" onClick={() => setStage('app')}>
            Sign In
          </button>
          <button className="ghost-button">Continue with Google</button>
          <button className="link-button" onClick={() => setStage('onboarding')}>
            Create Account
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'onboarding') {
    return (
      <div className="onboarding-shell">
        <div className="onboarding-panel glass-panel">
          <div className="onboarding-header">
            <p className="eyebrow">Step {onboardingStep + 1} of {onboardingSteps.length}</p>
            <h1>{activeStep.title}</h1>
            <p>Build your LiverCare AI profile with guided insights.</p>
          </div>
          <div className="onboarding-fields">
            {activeStep.fields.map((field) => (
              <label key={field}>
                {field}
                <input type="text" placeholder={`Enter ${field.toLowerCase()}`} />
              </label>
            ))}
          </div>
          <div className="button-row">
            <button
              className="ghost-button"
              onClick={() => setOnboardingStep((step) => Math.max(step - 1, 0))}
              disabled={onboardingStep === 0}
            >
              Back
            </button>
            {onboardingStep < onboardingSteps.length - 1 ? (
              <button className="primary-button" onClick={() => setOnboardingStep((step) => step + 1)}>
                Continue
              </button>
            ) : (
              <button className="primary-button" onClick={() => setStage('app')}>
                Finish Setup
              </button>
            )}
          </div>
        </div>
        <div className="onboarding-visual glass-panel">
          <div className="companion-avatar large">💊</div>
          <h2>AI is analyzing your health history...</h2>
          <p>Upload reports, scan documents, or enter your medical details manually.</p>
          <div className="upload-actions">
            <button className="ghost-button">Upload PDF</button>
            <button className="ghost-button">Scan with Camera</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar glass-panel">
        <div className="sidebar-brand">
          <div className="brand-mark">LC</div>
          <div>
            <p>LiverCare AI</p>
            <span>Understand. Learn. Improve.</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${currentPage === item.label ? 'active' : ''}`}
              onClick={() => setCurrentPage(item.label)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-status glass-panel status-card">
          <p className="eyebrow">AI Health Status</p>
          <div className="status-pill success">🟢 AI monitoring active</div>
        </div>
      </aside>
      <main className="content-shell">
        <header className="topbar glass-panel">
          <div>
            <p className="eyebrow">Good Morning 👋</p>
            <h1>Welcome to LiverCare AI</h1>
          </div>
          <div className="top-actions">
            <button className="ghost-button">Notifications</button>
            <button className="ghost-button">Profile</button>
          </div>
        </header>
        <div className="page-frame">
          <div className="page-header">
            <div>
              <p className="eyebrow">{pageTitle}</p>
              <h2>{currentPage}</h2>
            </div>
            <div className="pill-row">
              <span>AI Health Brain</span>
              <span>Patient profile connected</span>
            </div>
          </div>
          {renderPageContent()}
        </div>
      </main>
      <aside className="rightbar glass-panel companion-sidebar">
        <h3>Vitals + Companion</h3>
        <div className="stat-card">
          <span>Step Goal</span>
          <strong>4,250 / 6,000</strong>
        </div>
        <div className="stat-card">
          <span>Today's Score</span>
          <strong>82</strong>
        </div>
        <div className="companion-snippet">
          <div className="companion-avatar">😊</div>
          <div>
            <p>Meet your LiverCare Buddy</p>
            <span>Happy & motivating</span>
          </div>
        </div>
        <div className="status-list glass-panel">
          <p className="eyebrow">AI Reminders</p>
          <ul>
            <li>💧 Hydration reminder</li>
            <li>🧪 New lab report available</li>
            <li>🎮 New game challenge</li>
          </ul>
        </div>
      </aside>
      <nav className="mobile-nav glass-panel">
        {navItems.slice(0, 5).map((item) => (
          <button key={item.label} onClick={() => setCurrentPage(item.label)}>
            <span>{item.icon}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
