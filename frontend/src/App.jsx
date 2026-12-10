import { useCallback, useEffect, useState } from 'react'
import './App.css'

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
}

async function request(path, options) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed (${response.status})`)
  }

  return response.status === 204 ? null : response.json()
}

function App() {
  const [records, setRecords] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [theme, setTheme] = useState(
    () => window.localStorage.getItem('contact-directory-theme') === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('contact-directory-theme', theme)
  }, [theme])

  const loadRecords = useCallback(async () => {
    try {
      setError('')
      setRecords(await request('/api/records'))
    } catch (loadError) {
      setError(`Could not load records. ${loadError.message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    request('/api/records')
      .then((loadedRecords) => {
        if (active) setRecords(loadedRecords)
      })
      .catch((loadError) => {
        if (active) setError(`Could not load records. Try after sometime! ${loadError.message}`)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      await request(editingId ? `/api/records/${editingId}` : '/api/records', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      })
      resetForm()
      await loadRecords()
    } catch (saveError) {
      setError(`Could not save record. ${saveError.message}`)
    } finally {
      setSaving(false)
    }
  }

  function startEditing(record) {
    setForm({
      name: record.name,
      email: record.email,
      phone: record.phone,
      address: record.address,
    })
    setEditingId(record.id)
    setError('')
    document.getElementById('record-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function deleteRecord(id) {
    if (!window.confirm('Delete this record? This cannot be undone.')) return

    setError('')
    try {
      await request(`/api/records/${id}`, { method: 'DELETE' })
      if (editingId === id) resetForm()
      await loadRecords()
    } catch (deleteError) {
      setError(`Could not delete record. ${deleteError.message}`)
    }
  }

  return (
    <main className="app-shell" data-theme={theme}>
      <header className="page-header">
        <div className="brand-mark" aria-hidden="true">CR</div>
        <div>
          <p className="eyebrow">CONTACT DIRECTORY</p>
          <h1>Keep your people close.</h1>
          <p className="page-description">A simple place to keep every important detail in one place.</p>
        </div>
        <button
          className="theme-toggle"
          type="button"
          onClick={() => setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-pressed={theme === 'dark'}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
      </header>

      {error && <div className="notice" role="alert">{error}</div>}

      <section className="content-grid" aria-label="Contact records">
        <section className="panel form-panel" id="record-form">
          <div className="section-heading">
            <div className="section-icon" aria-hidden="true">{editingId ? '↗' : '+'}</div>
            <div>
              <p className="eyebrow">{editingId ? 'UPDATE DETAILS' : 'NEW ENTRY'}</p>
              <h2>{editingId ? 'Edit contact' : 'Add a contact'}</h2>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" value={form.name} onChange={handleChange} placeholder="e.g. Alex Morgan" required />

            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} placeholder="alex@example.com" required />

            <label htmlFor="phone">Phone number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={handleChange} placeholder="+1 (555) 000-0000" required />

            <label htmlFor="address">Address</label>
            <textarea id="address" name="address" autoComplete="street-address" rows="3" value={form.address} onChange={handleChange} placeholder="Street, city, postal code" required />

            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add contact'}
                {!saving && <span aria-hidden="true">→</span>}
              </button>
              {editingId && <button className="button button-quiet" type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
          <p className="form-footnote"><span aria-hidden="true">●</span> Your contacts are saved to your PostgreSQL database.</p>
        </section>

        <section className="panel records-panel">
          <div className="records-heading">
            <div>
              <p className="eyebrow">YOUR DIRECTORY</p>
              <h2>All contacts <span className="count">{records.length}</span></h2>
            </div>
            <button className="refresh-button" type="button" onClick={loadRecords} aria-label="Refresh contacts" title="Refresh contacts">↻</button>
          </div>

          {loading ? (
            <div className="empty-state"><span className="loader" />Loading contacts…</div>
          ) : records.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">♡</div>
              <strong>No contacts yet</strong>
              <p>Add your first contact using the form.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>CONTACT</th><th>PHONE</th><th>ADDRESS</th><th><span className="visually-hidden">ACTIONS</span></th></tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div className="contact-name">{record.name}</div>
                        <a className="contact-email" href={`mailto:${record.email}`}>{record.email}</a>
                      </td>
                      <td className="secondary-cell">{record.phone}</td>
                      <td className="secondary-cell address-cell">{record.address}</td>
                      <td>
                        <div className="row-actions">
                          <button className="icon-button" type="button" onClick={() => startEditing(record)} aria-label={`Edit ${record.name}`} title="Edit">✎</button>
                          <button className="icon-button delete-button" type="button" onClick={() => deleteRecord(record.id)} aria-label={`Delete ${record.name}`} title="Delete">×</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="records-footer"><span className="status-dot" /> LIVE DATABASE <span>•</span> {records.length} {records.length === 1 ? 'RECORD' : 'RECORDS'}</div>
        </section>
      </section>

      <footer className="page-footer"><span>CONTACT DIRECTORY</span><span>Made for keeping in touch.</span></footer>
    </main>
  )
}

export default App
