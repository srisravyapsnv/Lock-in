// Accounts live in this browser only. Passwords are stored as salted PBKDF2 hashes,
// never as plain text. For accounts that work across devices you would need a server.
const USERS = 'lockin:users'
const SESSION = 'lockin:session'
export const dataKey = (id) => `lockin:data:${id}`

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    throw new Error('This browser is blocking storage. Turn off private mode or allow site data.')
  }
}

const users = () => read(USERS, [])
const publicUser = ({ id, username, email }) => ({ id, username, email })
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')

async function hash(password, salt) {
  if (!crypto.subtle) throw new Error('Open the site over https or on localhost to use accounts.')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 },
    key,
    256,
  )
  return hex(bits)
}

export const hasAccounts = () => users().length > 0

// Returns an object of field errors, empty when everything is fine.
export function checkSignup({ username, email, password }) {
  const errors = {}
  const list = users()
  const name = username.trim().toLowerCase()
  const mail = email.trim().toLowerCase()
  if (!/^[a-z0-9_]{3,20}$/.test(name)) errors.username = 'Use 3 to 20 letters, numbers or underscores.'
  else if (list.some((u) => u.username.toLowerCase() === name)) errors.username = 'That username is taken.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) errors.email = 'Enter an email like name@example.com.'
  else if (list.some((u) => u.email === mail)) errors.email = 'An account with this email already exists. Log in instead.'
  if (password.length < 8) errors.password = 'Use at least 8 characters.'
  return errors
}

export async function signUp({ username, email, password }) {
  const id = crypto.randomUUID()
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  const user = { id, username: username.trim(), email: email.trim().toLowerCase(), salt, hash: await hash(password, salt) }
  const list = users()
  // The first account keeps the tasks and streak made before accounts existed.
  const old = read('lockin:v1', null)
  if (old && list.length === 0) {
    write(dataKey(id), old)
    localStorage.removeItem('lockin:v1')
  }
  write(USERS, [...list, user])
}

export async function logIn(identifier, password, remember) {
  const value = identifier.trim().toLowerCase()
  const user = users().find((u) => u.email === value || u.username.toLowerCase() === value)
  if (!user || (await hash(password, user.salt)) !== user.hash) {
    throw new Error('That username or email and password do not match.')
  }
  endSession()
  ;(remember ? localStorage : sessionStorage).setItem(SESSION, user.id)
  return publicUser(user)
}

export function currentUser() {
  try {
    const id = sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION)
    const user = users().find((u) => u.id === id)
    return user ? publicUser(user) : null
  } catch {
    return null
  }
}

export function endSession() {
  try {
    sessionStorage.removeItem(SESSION)
    localStorage.removeItem(SESSION)
  } catch {
    // Nothing to clear when storage is blocked.
  }
}

export async function changePassword(id, current, next) {
  const list = users()
  const user = list.find((u) => u.id === id)
  if ((await hash(current, user.salt)) !== user.hash) throw new Error('Your current password is not right.')
  if (next.length < 8) throw new Error('Use at least 8 characters for the new password.')
  user.hash = await hash(next, user.salt)
  write(USERS, list)
}

export async function deleteAccount(id, password) {
  const list = users()
  const user = list.find((u) => u.id === id)
  if ((await hash(password, user.salt)) !== user.hash) throw new Error('That password is not right.')
  write(USERS, list.filter((u) => u.id !== id))
  localStorage.removeItem(dataKey(id))
}
