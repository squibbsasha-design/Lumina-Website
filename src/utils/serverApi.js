// Talks to the Lumina game-server plugin through the local Vite proxy (/lumina -> https://127.0.0.1:443).
//
// Every call is made as the signed-in website account. A website account is the same as a game
// account (same username + password), and the server decides which character a call acts on from
// that sign-in - the browser cannot pick someone else's UID. Admin accounts may target another UID.

import { reactive } from 'vue'

const SESSION_KEY = 'lumina_session'
const TARGET_KEY = 'lumina_admin_target'

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY)) || {}
  } catch {
    return {}
  }
}

/** The signed-in account: { token, username, uid, admin, hasCharacter }. Empty when signed out. */
export const session = reactive(loadSession())

/** Whether the sign-in box is showing, and which tab. */
export const authUi = reactive({ open: false, mode: 'login', reason: '' })

export function openSignIn(mode = 'login', reason = '') {
  authUi.mode = mode
  authUi.reason = reason
  authUi.open = true
}

function saveSession(data) {
  session.token = data.token ?? session.token
  session.username = data.username
  session.uid = data.uid
  session.admin = !!data.admin
  session.hasCharacter = !!data.hasCharacter
  localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session }))
}

function clearSession() {
  for (const k of Object.keys(session)) delete session[k]
  localStorage.removeItem(SESSION_KEY)
}

export const isSignedIn = () => !!session.token

function authHeaders() {
  return session.token ? { Authorization: `Bearer ${session.token}` } : {}
}

async function readJson(res) {
  try {
    return await res.json()
  } catch {
    return { ok: false, error: `Server error (${res.status})` }
  }
}

async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body || {}),
  })
  return readJson(res)
}

export async function signIn(username, password) {
  const data = await post('/lumina/auth/login', { username, password })
  if (data.ok) saveSession(data)
  return data
}

export async function signUp(username, password) {
  const data = await post('/lumina/auth/register', { username, password })
  if (data.ok) saveSession(data)
  return data
}

export async function signOut() {
  try {
    await post('/lumina/auth/logout')
  } catch {
    /* signing out locally is enough */
  }
  clearSession()
}

/** Re-check the session with the server (e.g. after the game created the character). */
export async function refreshMe() {
  if (!session.token) return
  try {
    const res = await fetch('/lumina/auth/me', { headers: authHeaders() })
    if (res.status === 401) {
      clearSession()
      return
    }
    const data = await readJson(res)
    if (data.ok) saveSession(data)
  } catch {
    /* server offline - keep the local session */
  }
}

/** UID shown in the UI: an admin's chosen target, otherwise your own character. */
export function getUid() {
  if (session.admin) return localStorage.getItem(TARGET_KEY) || session.uid || ''
  return session.uid || ''
}

/** Admins only: pick which UID commands target. Ignored by the server for everyone else. */
export function setUid(uid) {
  if (session.admin) localStorage.setItem(TARGET_KEY, String(uid || ''))
}

/** GET a /lumina endpoint as the signed-in account. */
export async function apiGet(path, params = {}) {
  if (!session.token) {
    openSignIn('login', 'Sign in to use this')
    return { ok: false, error: 'Please sign in' }
  }
  const url = new URL(path, window.location.origin)
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }
  const res = await fetch(url, { headers: authHeaders() })
  if (res.status === 401) {
    clearSession()
    openSignIn('login', 'Your sign-in expired - please sign in again')
    return { ok: false, error: 'Please sign in' }
  }
  return readJson(res)
}

// Only admins may name a target UID; for everyone else the server uses their own character.
const target = (uid) => (session.admin && uid ? { uid } : {})

/** Grant an item/character/weapon to your character. */
export async function grant(uid, type, id, count = 1) {
  return apiGet('/lumina/grant', { ...target(uid), type, id, count })
}

/** Run a server control action (quests, teleports, god mode, spawn, etc.) on your character. */
export async function control(uid, action, extra = {}) {
  return apiGet('/lumina/control', { ...target(uid), action, ...extra })
}
