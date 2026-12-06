/*
 * App.jsx - The main page: sidebar (search + selected area) and the map.
 *
 * Stage 4: search, draw, edit, clear.
 * Stage 5: Analyze sends the polygon to the backend and shows the real results.
 * Stage 8: "Exclude" areas inside the outline that are not turf (e.g. dirt infields).
 * Accounts: optional log in; each analysis is saved to the user's history.
 * UI redesign (2026-11-23): full-screen map, slim top bar (logo, search, account menu) and a
 * floating panel with tabs (Analyze / My Fields / AI Check / AI Diagnosis); on phones the panel is a
 * bottom sheet. Only the layout changed: the same components, state and API calls as before.
 * All tabs stay mounted (just hidden), so nothing reloads or re-runs when you switch tabs.
 * Version 2 (2026-11-25, student requests): dates default to "the 2 weeks up to yesterday" and
 * can't be reversed; My Fields / AI Check / Ask AI need an account; the AI tools have a field
 * drop-down (FieldPicker.jsx); Ask AI only works after picking ONE field.
 * Version 2, second round (2026-11-25): search on the left; logging in happens on the separate
 * /login page; saving is a separate choice ("Save & analyze" vs "Analyze only") and a name can
 * only be used once (pop-up: replace or not); any address can be searched, with a pop-up when a
 * place is outside Colorado; a note about the background map's date.
 * Round 3: "Save" and "Analyze" are two separate buttons. Save keeps the outline + excluded areas
 * under a name in My Fields (no dates, no analysis: POST /api/fields); Analyze never saves.
 * "Show on map" keeps the current dates, so Analyze works right after it.
 * Grass regions (2026-11-25): a drawn field's US grass region is detected from its location
 * (turfRegions.js, approximate) and can be changed; it is sent to the analysis and Ask AI.
 * Only Region 3 (Denver-area fields) is validated; elsewhere a "not validated" notice is shown.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapView from './MapView.jsx';
import SearchBox from './SearchBox.jsx';
import Results from './Results.jsx';
import AccountPanel, { SavedAnalyses } from './AccountPanel.jsx';
import MyFields from './MyFields.jsx';
import WhatIf from './WhatIf.jsx';
import AIWeatherCheck from './AIWeatherCheck.jsx';
import AskSpectralTurf from './AskSpectralTurf.jsx';
import Panel from './Panel.jsx';
import FieldPicker, { distinctFields } from './FieldPicker.jsx';
import { AccountMenu, EmptyState, ResultsSkeleton, Spinner } from './AppChrome.jsx';
import { Icon, Logo } from './Icons.jsx';
import { Link, navigate } from './router.jsx';
import Modal from './Modal.jsx';
import PrivacyControls from './PrivacyControls.jsx'; // Version 2.0: download my data / delete my account
import PhotoCheck, { AI_DISCLAIMER } from './PhotoCheck.jsx'; // Stage 11 (2026-11-26): "Check a photo"
import { OUTSIDE_COLORADO_MESSAGE, isInColorado, polygonCenter } from './region.js';
import { DATA as REGION_DATA, REGIONS, VALIDATED_REGION, regionById, regionOfPolygon, regionStatus } from './turfRegions.js';
import { analyzeArea, currentUser, deleteHistoryItem, getHistory, logOut, saveField } from './api.js';
import { checkPolygon } from './polygonCheck.js';

// Dates as YYYY-MM-DD in the user's own time zone (Version 2).
function isoDay(date) {
  return date.toLocaleDateString('en-CA');
}
function daysBefore(day, n) {
  const d = new Date(`${day}T12:00:00`); // midday, so daylight-saving changes can't skip a day
  d.setDate(d.getDate() - n);
  return isoDay(d);
}
const DATE_RANGE_DAYS = 14; // default search window: 2 weeks (a project choice)

export default function App() {
  // The drawn area (or null if nothing is drawn yet).
  const [polygon, setPolygon] = useState(null);
  // Parts inside the outline that are not turf, like dirt infields (list of shapes).
  const [exclusions, setExclusions] = useState([]);
  // Set when an "Exclude" button is clicked; tells the map to start drawing one.
  const [excludeRequest, setExcludeRequest] = useState(null);
  // True while the user is dragging corners (between "Edit shape" and "Save shape").
  const [editing, setEditing] = useState(false);
  // The place picked in the search box; the map zooms to it.
  const [searchTarget, setSearchTarget] = useState(null);

  // Analysis options and results.
  // Version 2: "To" = yesterday (the day before you use the app), "From" = 2 weeks before that.
  const [end, setEnd] = useState(() => daysBefore(isoDay(new Date()), 1));
  const [start, setStart] = useState(() => daysBefore(daysBefore(isoDay(new Date()), 1), DATE_RANGE_DAYS));
  // "To" can never be before "From": moving one past the other moves the other one too.
  function changeStart(day) {
    setStart(day);
    if (day && end && day > end) setEnd(day);
  }
  function changeEnd(day) {
    setEnd(day);
    if (day && start && day < start) setStart(daysBefore(day, DATE_RANGE_DAYS));
  }
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  // Counts analyses, so an old, slow answer can't show up for a newer shape.
  const requestCount = useRef(0);
  // Which analysis picture is shown on the map: 'ndvi', 'ndmi', 'true_color', or 'none'.
  const [layer, setLayer] = useState('ndvi');

  // Accounts: who is logged in (null = visitor) and their saved analyses.
  const [user, setUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  // The name an analysis is saved under (only used when logged in).
  const [fieldName, setFieldName] = useState('');
  // Set by "Show on map": tells the map to draw a saved outline and exclusions.
  const [loadRequest, setLoadRequest] = useState(null);

  // Version 2: which field each AI tool uses: 'map' (the field on the map) or a saved
  // analysis id (as text). Ask AI starts with nothing picked: you must pick a field first.
  const [checkField, setCheckField] = useState('map');
  const [whatIfField, setWhatIfField] = useState('map');
  const [askField, setAskField] = useState('');
  const myFields = useMemo(() => distinctFields(history), [history]);
  const savedField = (value) => myFields.find((f) => String(f.id) === value) || null;
  const pickedName = (value) => (value === 'map' ? 'Field on the Map' : savedField(value)?.name || 'Unnamed Field');

  // Version 2: pop-ups ("replace the saved field?" and "outside Colorado") and the last saved name.
  const [replaceAsk, setReplaceAsk] = useState(null); // {name, ids} or null
  const [regionWarning, setRegionWarning] = useState(false);
  const [saving, setSaving] = useState(false);
  // Grass region chosen by the user (null = use the one detected from the field's location).
  const [regionChoice, setRegionChoice] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');

  // Layout only (UI redesign): which tab is shown, the account menu, and the panel/sheet.
  const [tab, setTab] = useState('analyze');
  const [accountOpen, setAccountOpen] = useState(() => window.location.hash === '#account');
  // Version 2.0: a short message after the account was deleted (the account menu is gone by then).
  const [accountNotice, setAccountNotice] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false); // phones: bottom sheet pulled up?
  const [panelHidden, setPanelHidden] = useState(false); // desktop: panel tucked away?
  const panelScroll = useRef(null);
  function openTab(id) {
    if (id !== tab && panelScroll.current) panelScroll.current.scrollTop = 0; // each tab starts at its top
    setTab(id);
    setSheetOpen(true);
    setPanelHidden(false);
  }
  // A new outline or a new result: show the Analyze tab so the next step is visible.
  useEffect(() => {
    if (polygon) openTab('analyze');
  }, [polygon]);

  // When the page opens, check whether a saved login is still valid.
  useEffect(() => {
    currentUser().then(setUser);
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      setHistory(await getHistory());
      setHistoryError('');
    } catch (e) {
      setHistoryError(`Could not load your saved analyses. ${e.message}`);
    }
  }, []);

  // Load the history whenever someone logs in; empty it when they log out.
  useEffect(() => {
    if (user) refreshHistory();
    else setHistory([]);
  }, [user, refreshHistory]);

  async function handleLogOut() {
    await logOut().catch(() => {});
    setUser(null);
  }

  async function handleDelete(item) {
    try {
      await deleteHistoryItem(item.id);
    } catch (e) {
      setHistoryError(e.message);
    }
    refreshHistory();
  }

  // Put a saved field back on the map with the same dates, ready to analyze again.
  // Version 2: the dates are NOT changed (a saved field has no dates), so you can analyze it
  // right away with the dates already in the Analyze tab.
  function handleShowSaved(item) {
    setEditing(false);
    setFieldName(item.name);
    setLoadRequest({ geometry: item.geometry, exclusions: item.exclusions, id: Date.now() });
    openTab('analyze');
  }

  // The picture for the map. useMemo keeps it the same object until the result
  // or layer changes, so the map doesn't redraw it on every keystroke.
  const overlay = useMemo(() => {
    if (!result || layer === 'none') return null;
    return { url: result.images[layer], bounds: result.box };
  }, [result, layer]);

  const check = polygon ? checkPolygon(polygon) : null;
  const datesOk = start && end && start <= end;
  const canAnalyze = check?.ok && !editing && !loading && datesOk;

  // Whenever the shapes change, old results no longer match them, so remove them.
  // (useCallback keeps these the same functions, so the map isn't rebuilt.)
  const forgetResults = useCallback(() => {
    requestCount.current += 1;
    setResult(null);
    setError('');
    setLoading(false);
    setSaveMessage('');
  }, []);
  const handlePolygonChange = useCallback((newPolygon) => {
    setPolygon(newPolygon);
    setRegionChoice(null); // a new outline: detect its region again
    forgetResults();
  }, [forgetResults]);
  const handleExclusionsChange = useCallback((newExclusions) => {
    setExclusions(newExclusions);
    forgetResults();
  }, [forgetResults]);

  function clearArea() {
    setEditing(false);
    handlePolygonChange(null);
    handleExclusionsChange([]);
  }

  // Roughly how much is excluded (overlaps or parts outside the outline would be
  // counted twice, so this is "about"; the backend reports the exact pixel count).
  const excludedM2 = exclusions.reduce((sum, shape) => sum + shape.areaM2, 0);

  // Version 2: "Analyze" only looks at the satellite data. It never saves anything.
  async function handleAnalyze() {
    const thisRequest = ++requestCount.current;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const exclude = exclusions.map((shape) => shape.geojson);
      const data = await analyzeArea(polygon.geojson, exclude, start, end, '', false, fieldRegion);
      if (thisRequest === requestCount.current) setResult(data);
    } catch (e) {
      if (thisRequest === requestCount.current) setError(e.message);
    } finally {
      if (thisRequest === requestCount.current) setLoading(false);
    }
  }

  // Version 2: "Save" keeps the outline + excluded areas under a name in My Fields.
  // replaceIds = older saves with the same name, deleted only AFTER the new one is saved.
  async function doSave(replaceIds = []) {
    const name = fieldName.trim();
    setSaving(true);
    setSaveMessage('');
    try {
      await saveField(name, polygon.geojson, exclusions.map((shape) => shape.geojson));
      for (const id of replaceIds) {
        await deleteHistoryItem(id).catch(() => {});
      }
      setSaveMessage(`✓ Saved to My Fields as “${name}”.`);
    } catch (e) {
      setSaveMessage(`Not saved: ${e.message}`);
    } finally {
      setSaving(false);
      refreshHistory();
    }
  }

  // A name can only be used once. If it is taken, ask before replacing.
  function handleSave() {
    const name = fieldName.trim();
    const sameName = history.filter((item) => item.name.trim().toLowerCase() === name.toLowerCase());
    if (sameName.length > 0) setReplaceAsk({ name, ids: sameName.map((item) => item.id) });
    else doSave();
  }

  const excludeShapes = exclusions.map((shape) => shape.geojson);
  const today = new Date().toLocaleDateString('en-CA');
  const detectedRegion = polygon ? regionOfPolygon(polygon.geojson) : null;
  const fieldRegion = regionChoice ?? detectedRegion;
  // The region of a field picked in a drop-down ('map' or a saved id), for the AI notices.
  const regionOfPick = (value) => (value === 'map' ? fieldRegion : regionOfPolygon(savedField(value)?.geometry));
  function notValidatedNotice(regionId) {
    if (!regionId || regionId === VALIDATED_REGION) return null;
    return (
      <p className="notice notice-warn">
        ⚠ This field is in Region {regionId}: {regionById(regionId).name}. The AI model was trained only on
        Denver-area fields (Region 3), so it is not validated for this region yet.
      </p>
    );
  }
  const fieldOutsideColorado = polygon
    ? !isInColorado(polygonCenter(polygon.geojson).lat, polygonCenter(polygon.geojson).lon)
    : false;
  const TABS = [
    { id: 'analyze', label: 'Analyze', icon: 'draw' },
    { id: 'myfields', label: 'My Fields', icon: 'list', needsAccount: true },
    { id: 'aicheck', label: 'AI Check', icon: 'chart', needsAccount: true },
    // 2026-11-26 (student + mentor): tab renamed "Ask AI" -> "AI Diagnosis"; photo check first, then Ask.
    { id: 'ask', label: 'AI Diagnosis', icon: 'chat', needsAccount: true },
  ];

  // Version 2: My Fields, AI Check and Ask AI need an account. This is what they show instead.
  function loginNeeded(icon, title) {
    return (
      <EmptyState
        icon={icon}
        title={title}
        action={(
          <button type="button" onClick={() => navigate('/login')}>
            Log In or Create an Account
          </button>
        )}
      >
        <p>
          My Fields, the AI checks and AI Diagnosis need a free account (username and password only).
          Analyzing a field works without one.
        </p>
      </EmptyState>
    );
  }

  // Ask AI: a field must be picked first, and it must still exist.
  const mapAskable = Boolean(check?.ok && !editing);
  const askReady = askField === 'map' ? mapAskable : Boolean(savedField(askField));

  return (
    <div className="app-shell" data-sheet={sheetOpen ? 'open' : 'closed'} data-panel={panelHidden ? 'hidden' : 'shown'}>
      {/* ---- Slim top bar: logo, place search, account ---- */}
      <header className="app-topbar">
        <Link to="/" className="brand" aria-label="TurfSage SI home">
          <Logo size={30} />
          <span className="brand-name">TurfSage SI</span>
        </Link>
        {/* Version 2: the place search moved into the Analyze tab (student request). */}
        {!user ? (
          // Version 2: logging in happens on the separate /login page, not inside the app.
          <Link to="/login" className="account-login">
            <Icon name="user" size={18} />
            <span className="account-label">Log In</span>
          </Link>
        ) : (
        <AccountMenu user={user} open={accountOpen} onOpenChange={setAccountOpen}>
          <AccountPanel
            user={user}
            onUserChange={setUser}
            onLogOut={handleLogOut}
            history={history}
            historyError={historyError}
            onShow={(item) => {
              handleShowSaved(item);
              setAccountOpen(false);
              openTab('analyze');
            }}
            onDelete={handleDelete}
          />
          {user && (
            <PrivacyControls
              user={user}
              onDeleted={() => {
                setUser(null);
                setAccountOpen(false);
                setAccountNotice('Your account and everything saved under it were permanently deleted.');
              }}
            />
          )}
        </AccountMenu>
        )}
      </header>

      {accountNotice && (
        <p className="account-notice" role="status">
          {accountNotice}{' '}
          <button type="button" className="link-button" onClick={() => setAccountNotice('')}>OK</button>
        </p>
      )}

      <div className="app-stage">
        <MapView
          polygon={polygon}
          onPolygonChange={handlePolygonChange}
          exclusions={exclusions}
          onExclusionsChange={handleExclusionsChange}
          excludeRequest={excludeRequest}
          editing={editing}
          onEditingChange={setEditing}
          searchTarget={searchTarget}
          loadRequest={loadRequest}
          overlay={overlay}
        />
        {/* Version 2: when the background map is from (it is only for drawing). */}
        <p className="map-date-note">
          Background map is for drawing only. Satellite photo layer: Esri, taken about June 1, 2025
          (date checked at one Colorado field; it can differ by place). The analysis uses Sentinel-2
          images from your chosen dates.
        </p>

        {replaceAsk && (
          <Modal
            title="Replace the Saved Field?"
            onClose={() => setReplaceAsk(null)}
            buttons={[
              {
                label: 'Replace It',
                onClick: () => {
                  const ids = replaceAsk.ids;
                  setReplaceAsk(null);
                  doSave(ids);
                },
              },
              { label: "Don't replace", secondary: true, onClick: () => setReplaceAsk(null) },
            ]}
          >
            <p>
              You already have a field saved as <strong>“{replaceAsk.name}”</strong>
              {replaceAsk.ids.length > 1 ? ` (${replaceAsk.ids.length} saved entries)` : ''}.
            </p>
            <p>
              Replace it with the field on the map? The old one will be deleted once the new one is saved.
              Or choose “Don&apos;t replace” and type a different name.
            </p>
          </Modal>
        )}
        {regionWarning && (
          <Modal
            title="Outside Colorado"
            onClose={() => setRegionWarning(false)}
            buttons={[{ label: 'I Understand', onClick: () => setRegionWarning(false) }]}
          >
            <p>{OUTSIDE_COLORADO_MESSAGE}</p>
          </Modal>
        )}

        {panelHidden && (
          <button type="button" className="panel-reveal" onClick={() => setPanelHidden(false)}>
            <Icon name="chevronRight" size={18} /> Show panel
          </button>
        )}

        {/* ---- Floating panel (desktop) / bottom sheet (phones) ---- */}
        <aside className="float-panel" aria-label="TurfSage SI tools">
          <button
            type="button"
            className="sheet-handle"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(!sheetOpen)}
          >
            <span className="handle-bar" aria-hidden="true" />
            <span className="visually-hidden">{sheetOpen ? 'Lower the panel' : 'Raise the panel'}</span>
          </button>
          <div className="panel-tabs" role="tablist" aria-label="Tools">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`tabpanel-${t.id}`}
                className="panel-tab"
                onClick={() => openTab(t.id)}
              >
                <Icon name={t.icon} size={18} />
                <span>{t.label}</span>
                {t.needsAccount && !user && <span className="tab-lock" title="Needs an account" aria-label="needs an account">🔒</span>}
                {t.id === 'aicheck' && result && user && <span className="tab-dot" title="Ready for this field" />}
              </button>
            ))}
            <button
              type="button"
              className="icon-button panel-hide"
              onClick={() => setPanelHidden(true)}
              aria-label="Hide the panel"
              title="Hide the panel"
            >
              <Icon name="chevronLeft" size={18} />
            </button>
          </div>

          <div className="panel-scroll" ref={panelScroll}>
            {/* ===== Analyze ===== */}
            <div role="tabpanel" id="tabpanel-analyze" aria-labelledby="tab-analyze" hidden={tab !== 'analyze'}>
              {/* Version 2: place search at the top of the Analyze tab. */}
              <div className="panel-search">
                <SearchBox
                  onSelect={(target) => {
                    setSearchTarget(target);
                    setSheetOpen(false); // phones: show the map
                    if (target.outsideColorado) setRegionWarning(true);
                  }}
                />
              </div>
              {!polygon ? (
                <EmptyState icon="draw" title="Draw a Field to Get Started">
                  <ol className="steps">
                    <li>Search for a park, school, or address in the search box above.</li>
                    <li>Click the <strong>polygon +</strong> or <strong>rectangle +</strong> tool on the map, then click around the grass. Click the first point again to finish.</li>
                    <li>Several grass areas with walkways between them? <strong>Draw Another Shape</strong> for each one. All your shapes together are one field (overlapping shapes are joined).</li>
                    <li>Include <strong>only turf</strong>. Leave out pavement and buildings around the field.</li>
                    <li>Dirt infields, tracks, or paths <strong>inside</strong> the field? Cut them out afterwards with the <strong>✂ buttons</strong> on the map.</li>
                  </ol>
                  <p className="muted">Want an earlier field? Open <strong>My Fields</strong> and press Show on Map.</p>
                </EmptyState>
              ) : (
                <Panel
                  id="v2-field"
                  title="Your Field"
                  defaultOpen
                  openWhen={polygon}
                  status={check ? (check.ok ? `${Math.round(check.facts.areaM2).toLocaleString()} m²` : '⚠ needs a fix') : null}
                >
                  {check && (
                    <>
                      <div className="key-numbers">
                        <div className="key-number">
                          <span className="key-value">{check.facts.acres.toFixed(2)}</span>
                          <span className="key-label">acres</span>
                        </div>
                        <div className="key-number">
                          <span className="key-value">{check.facts.pixels10m.toLocaleString()}</span>
                          <span className="key-label">10 m pixels (NDVI)</span>
                        </div>
                        <div className="key-number">
                          <span className="key-value">{check.facts.pixels20m.toLocaleString()}</span>
                          <span className="key-label">20 m pixels (NDMI)</span>
                        </div>
                      </div>

                      <div className="region-box">
                        {fieldRegion ? (
                          <p>
                            This field is in <strong>Region {fieldRegion}: {regionById(fieldRegion).name}</strong>
                            {regionChoice ? ' (changed by you)' : ' (detected from its location)'}.{' '}
                            <span className={`region-chip ${fieldRegion === VALIDATED_REGION ? 'ok' : 'soon'}`}>
                              {regionStatus(fieldRegion)}
                            </span>
                          </p>
                        ) : (
                          <p>This field is outside the mapped US grass regions.</p>
                        )}
                        {fieldRegion && fieldRegion !== VALIDATED_REGION && (
                          <p className="notice notice-warn">⚠ {REGION_DATA.not_validated_note}</p>
                        )}
                        <label className="field-name">
                          Wrong Region? Change It
                          <select
                            value={regionChoice ?? ''}
                            onChange={(e) => setRegionChoice(e.target.value ? Number(e.target.value) : null)}
                          >
                            <option value="">
                              Detected automatically{detectedRegion ? ` (Region ${detectedRegion})` : ''}
                            </option>
                            {REGIONS.map((r) => (
                              <option key={r.id} value={r.id}>Region {r.id}: {r.name}</option>
                            ))}
                          </select>
                        </label>
                        <p className="muted">Region boundaries are approximate.</p>
                      </div>
                      {fieldOutsideColorado && (
                        <p className="notice notice-warn">⚠ {OUTSIDE_COLORADO_MESSAGE}</p>
                      )}
                      <p className="muted">
                        {check.facts.parts > 1
                          ? `This field has ${check.facts.parts} separate shapes; they are analyzed and saved together as one field. `
                          : ''}
                        To add another grass area to this field, draw another shape on the map.
                      </p>
                      {editing ? (
                        <p className="notice notice-info">
                          Editing: drag the white squares on the map to move corners. The numbers above
                          update when you click <strong>Save Shape</strong>.
                        </p>
                      ) : check.ok ? (
                        <p className="ok">✓ This area can be analyzed.</p>
                      ) : (
                        <ul className="problems">
                          {check.problems.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      )}

                      <div className="button-row">
                        {editing ? (
                          <button type="button" onClick={() => setEditing(false)}>
                            Save Shape
                          </button>
                        ) : (
                          <button type="button" className="secondary" onClick={() => setEditing(true)}>
                            Edit Shape
                          </button>
                        )}
                        <button type="button" className="secondary" onClick={clearArea}>
                          Clear Area
                        </button>
                      </div>

                      <div className="exclude-box">
                        <p>
                          <strong>Leave Out Non-Turf Parts</strong>
                          <br />
                          <span className="muted">
                            Inside your outline, cover anything that is not supposed to be grass (dirt
                            infields, tracks, paths). Those pixels are not analyzed at all. Use these
                            buttons or the − buttons on the map, once for each area.
                          </span>
                        </p>
                        <div className="button-row">
                          <button
                            type="button"
                            className="secondary"
                            disabled={editing}
                            onClick={() => setExcludeRequest({ kind: 'polygon' })}
                          >
                            Exclude a Polygon
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            disabled={editing}
                            onClick={() => setExcludeRequest({ kind: 'rectangle' })}
                          >
                            Exclude a Rectangle
                          </button>
                        </div>
                        {exclusions.length > 0 && (
                          <p className="muted">
                            Excluded: {exclusions.length} area{exclusions.length > 1 ? 's' : ''}, about{' '}
                            {Math.round(excludedM2).toLocaleString()} m².{' '}
                            <button type="button" className="link-button" onClick={() => handleExclusionsChange([])}>
                              Remove Exclusions
                            </button>
                          </p>
                        )}
                      </div>

                      <details>
                        <summary>Coordinates (GeoJSON sent to the backend)</summary>
                        <p className="muted">GeoJSON lists each corner as [longitude, latitude].</p>
                        <pre>{JSON.stringify(polygon.geojson, null, 2)}</pre>
                      </details>
                    </>
                  )}
                </Panel>
              )}

              <Panel
                id="v2-analysis"
                title="Satellite Analysis"
                defaultOpen
                openWhen={result}
                status={loading ? 'analyzing…' : result ? `image ${result.observation?.date}` : null}
              >
                <div className="dates">
                  <label>
                    From
                    <input type="date" value={start} onChange={(e) => changeStart(e.target.value)} />
                  </label>
                  <label>
                    To
                    <input type="date" value={end} onChange={(e) => changeEnd(e.target.value)} />
                  </label>
                </div>
                {!datesOk && <p className="problems">The start date must be on or before the end date.</p>}
                <p className="muted">
                  The app picks the least-cloudy Sentinel-2 image in this date range.
                </p>
                {/* Version 2: Analyze never saves. Saving is the OPTIONAL button below. */}
                <button type="button" className="btn-block" onClick={handleAnalyze} disabled={!canAnalyze}>
                  {loading && <Spinner />}
                  {loading ? 'Analyzing…' : 'Analyze'}
                </button>
                {!polygon && <p className="muted">Draw an area first.</p>}
                {editing && <p className="muted">Click Save shape before analyzing.</p>}

                {/* Optional: save the field (outline + excluded areas + name) to My Fields. */}
                <div className="save-box">
                  <p className="save-title">
                    <strong>Save This Field</strong> <span className="muted">(Optional)</span>
                  </p>
                  {user ? (
                    <>
                      <label className="field-name">
                        Field Name
                        <input
                          value={fieldName}
                          maxLength={80}
                          placeholder="e.g. Village Greens north field"
                          onChange={(e) => setFieldName(e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="secondary btn-block"
                        onClick={handleSave}
                        disabled={!check?.ok || editing || saving || !fieldName.trim()}
                      >
                        {saving ? 'Saving…' : 'Save to My Fields'}
                      </button>
                      <p className="muted">
                        You don&apos;t have to save to analyze. Saving keeps the outline so you can open it
                        again from My Fields.
                      </p>
                      {saveMessage && (
                        <p className={saveMessage.startsWith('✓') ? 'ok' : 'problems'}>{saveMessage}</p>
                      )}
                    </>
                  ) : (
                    <p className="muted">
                      <Link to="/login">Log In</Link> to save fields to My Fields.
                    </p>
                  )}
                </div>
                {loading && (
                  <p className="muted">Downloading real Sentinel-2 data. This can take up to a minute.</p>
                )}
                {error && (
                  <p className="problems-box">
                    <strong>Analysis Failed.</strong> {error}
                  </p>
                )}
              </Panel>

              {loading && <ResultsSkeleton />}
              {result && <Results result={result} layer={layer} onLayerChange={setLayer} />}
              {result && (
                <button
                  type="button"
                  className="secondary btn-block"
                  onClick={() => {
                    setCheckField('map');
                    openTab('aicheck');
                  }}
                >
                  <Icon name="chart" size={18} /> See the AI Weather Check for This Field
                </button>
              )}

              <Panel id="v2-goodtoknow" title="Good to Know" className="limits">
                <p>
                  Sentinel-2 pixels are 10 m wide (20 m for moisture), so small dry patches may not show up,
                  and pixels at the edges can mix grass with dirt or pavement. The background photo is only
                  for drawing. The analysis uses Sentinel-2 data.
                </p>
              </Panel>
            </div>

            {/* ===== My Fields ===== */}
            <div role="tabpanel" id="tabpanel-myfields" aria-labelledby="tab-myfields" hidden={tab !== 'myfields'}>
              {!user ? (
                <EmptyState
                  icon="list"
                  title="Save Fields to Rank Them"
                  action={(
                    <button type="button" onClick={() => navigate('/login')}>
                      Log In or Create an Account
                    </button>
                  )}
                >
                  <p>
                    With a free account (username and password only), every analysis is saved, and
                    the AI can rank your fields so the one that most needs a visit comes first.
                  </p>
                </EmptyState>
              ) : (
                <>
                  <Panel id="v2-ranking" title="AI Priority Ranking" defaultOpen>
                    <MyFields user={user} onShow={handleShowSaved} />
                  </Panel>
                  <Panel id="v2-saved" title="Saved Fields" defaultOpen status={`${history.length}`}>
                    <SavedAnalyses
                      history={history}
                      historyError={historyError}
                      onShow={handleShowSaved}
                      onDelete={handleDelete}
                    />
                  </Panel>
                </>
              )}
            </div>

            {/* ===== AI Check: Weather Check + What if? ===== */}
            <div role="tabpanel" id="tabpanel-aicheck" aria-labelledby="tab-aicheck" hidden={tab !== 'aicheck'}>
              {!user ? loginNeeded('chart', 'Log in to use the AI checks') : (
                <>
                  <Panel id="v2-weathercheck" title="AI Weather Check" defaultOpen>
                    <FieldPicker
                      label="Field to check"
                      value={checkField}
                      onChange={setCheckField}
                      fields={myFields}
                      mapAvailable={Boolean(result && polygon)}
                    />
                    {notValidatedNotice(regionOfPick(checkField))}
                    {checkField === 'map' ? (
                      result && polygon ? (
                        <AIWeatherCheck
                          key={JSON.stringify([polygon.geojson, excludeShapes, end])}
                          geometry={polygon.geojson}
                          exclude={excludeShapes}
                          defaultAsOf={end}
                        />
                      ) : (
                        <EmptyState icon="chart" title="Analyze a Field First">
                          <p>
                            After an analysis, the AI compares the newest clear image with what it expected
                            from recent weather. Or pick one of your saved fields above.
                          </p>
                        </EmptyState>
                      )
                    ) : savedField(checkField) && (
                      <AIWeatherCheck
                        key={`saved-${checkField}`}
                        geometry={savedField(checkField).geometry}
                        exclude={savedField(checkField).exclusions}
                        defaultAsOf={savedField(checkField).end}
                      />
                    )}
                  </Panel>
                  <Panel id="v2-whatif" title="What-If Simulator" defaultOpen>
                    <FieldPicker
                      label="Field for the scenario"
                      value={whatIfField}
                      onChange={setWhatIfField}
                      fields={myFields}
                      mapAvailable={Boolean(check?.ok && !editing)}
                    />
                    {notValidatedNotice(regionOfPick(whatIfField))}
                    <WhatIf
                      geometry={whatIfField === 'map'
                        ? (check?.ok && !editing ? polygon.geojson : null)
                        : savedField(whatIfField)?.geometry || null}
                      exclude={whatIfField === 'map' ? excludeShapes : savedField(whatIfField)?.exclusions || []}
                      user={user}
                      fieldLabel={pickedName(whatIfField)}
                    />
                  </Panel>
                </>
              )}
            </div>

            {/* ===== AI Diagnosis (was "Ask AI"): photo check first, then Ask SpectralTurf ===== */}
            <div role="tabpanel" id="tabpanel-ask" aria-labelledby="tab-ask" hidden={tab !== 'ask'}>
              {!user ? loginNeeded('chat', 'Log in to use AI Diagnosis') : (
                <>
                {/* Stage 11 (2026-11-26): photo classifier - "looks most like" (preliminary) */}
                <Panel id="v2-photocheck" title="Photo AI Check" defaultOpen>
                  <PhotoCheck />
                </Panel>
                <Panel id="v2-ask" title="Ask TurfSage SI — Agent" defaultOpen>
                  <FieldPicker
                    label="First, pick the field your questions are about"
                    value={askReady ? askField : ''}
                    onChange={setAskField}
                    fields={myFields}
                    mapAvailable={mapAskable}
                    required
                  />
                  {!askReady ? (
                    <p className="notice notice-info">
                      Pick a field above to start. Every question will be about that one field.
                    </p>
                  ) : askField === 'map' ? (
                    <AskSpectralTurf
                      key="map"
                      field="screen"
                      region={fieldRegion}
                      fieldLabel="the field on the map"
                      geometry={polygon.geojson}
                      exclude={excludeShapes}
                      start={result ? start : null}
                      end={result ? end : null}
                      asOf={end && end < today ? end : today}
                      user={user}
                    />
                  ) : (
                    <AskSpectralTurf
                      key={`saved-${askField}`}
                      field={askField}
                      region={regionOfPick(askField)}
                      fieldLabel={pickedName(askField)}
                      geometry={null}
                      exclude={[]}
                      start={null}
                      end={null}
                      asOf={end && end < today ? end : today}
                      user={user}
                    />
                  )}
                </Panel>
                </>
              )}
              <p className="notice notice-info ai-disclaimer">⚠ {AI_DISCLAIMER}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
