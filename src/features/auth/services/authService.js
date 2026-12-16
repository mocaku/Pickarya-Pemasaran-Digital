import { levelFor, withProgress, savePreviewEvidence } from "./projectProgress"
import { normalizeUsername, usernameError, normalizeWhatsApp } from "../../../shared/utils/accountValidation"
import { previewNameTaken, previewNames } from "../../../shared/utils/previewIdentity"
const API_BASE_URL = import.meta.env.VITE_API_URL;

const USERS_KEY = "pickarya_users";
const SESSION_KEY = "pickarya_session";

const defaultUsers = [
{
id: 1,
email: "buyer@gmail.com",
password: "12345678",
role: "buyer",
username: "unainaina",
phone: "081234567890",
},
{
id: 2,
email: "artist@gmail.com",
password: "12345678",
role: "artist",
username: "azazarine",
artistLevel: "professional",
phone: "081234567891",
bankName: "MANDIRI",
bankAccountNumber: "099278",
},
];

const normalizeEmail = (email) => email.trim().toLowerCase();
export const canEditUsername = !API_BASE_URL || import.meta.env.VITE_ENABLE_USERNAME_EDIT === "true";

const getStoredUsers = () => {
const storedUsers = localStorage.getItem(USERS_KEY);

if (!storedUsers) {
localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
return defaultUsers;
}

const parsedUsers = JSON.parse(storedUsers);

const mergedUsers = [...parsedUsers];

defaultUsers.forEach((defaultUser) => {
const alreadyExists = mergedUsers.some(
(user) =>
String(user.id) === String(defaultUser.id) ||
normalizeEmail(user.email) === normalizeEmail(defaultUser.email) ||
normalizeUsername(user.username) === normalizeUsername(defaultUser.username)
);

if (!alreadyExists) {
  mergedUsers.push(defaultUser);
}

});

localStorage.setItem(USERS_KEY, JSON.stringify(mergedUsers));

return mergedUsers;
};

const saveUsers = (users) => {
localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const saveSession = (session) => {
localStorage.setItem(SESSION_KEY, JSON.stringify(session));
};

const removePassword = (user) => {
const { password, ...safeUser } = user;
return withProgress(safeUser);
};

const request = async (endpoint, options = {}) => {
const response = await fetch(API_BASE_URL + endpoint, {
headers: {
"Content-Type": "application/json",
...options.headers,
},
...options,
});

const data = await response.json().catch(() => ({}));

if (!response.ok) {
throw new Error(data.message || "Terjadi kesalahan");
}

return data;
};

export const checkEmailExists = async (email) => {
const normalizedEmail = normalizeEmail(email);

if (API_BASE_URL) {
const data = await request("/auth/check-email", {
method: "POST",
body: JSON.stringify({ email: normalizedEmail }),
});

return data.exists;

}

const users = getStoredUsers();
return users.some((user) => normalizeEmail(user.email) === normalizedEmail);
};

export const loginUser = async ({ email, password }) => {
const normalizedEmail = normalizeEmail(email);

if (API_BASE_URL) {
const data = await request("/auth/login", {
method: "POST",
body: JSON.stringify({ email: normalizedEmail, password }),
});

saveSession(data);
return data;

}

const users = getStoredUsers();
const user = users.find(
(item) => normalizeEmail(item.email) === normalizedEmail && item.password === password
);

if (!user) {
throw new Error("Password/email salah");
}

const session = {
token: "mock-token-" + user.id,
user: removePassword(user),
};

saveSession(session);
return session;
};

export const registerUser = async (payload) => {
const normalizedEmail = normalizeEmail(payload.email);
const normalizedUsername = normalizeUsername(payload.username);
const problem = usernameError(payload.username);
if (problem) throw new Error(problem);
const phone = normalizeWhatsApp(payload.phone);
if (!phone) throw new Error("Masukkan nomor WhatsApp Indonesia yang valid.");

if (API_BASE_URL) {
const data = await request("/auth/register", {
method: "POST",
body: JSON.stringify({
...payload,
phone,
email: normalizedEmail,
username: normalizedUsername,
}),
});

saveSession(data);
return data;

}

const users = getStoredUsers();

const emailExists = users.some(
(user) => normalizeEmail(user.email) === normalizedEmail
);

if (emailExists) {
throw new Error("Email sudah terdaftar/digunakan");
}

const usernameExists = previewNameTaken(users, normalizedUsername);

if (usernameExists) {
throw new Error("Username sudah digunakan");
}

const newUser = {
id: Date.now(),
email: normalizedEmail,
password: payload.password,
role: payload.role,
username: normalizedUsername,
phone,
artistLevel: payload.role === "artist" ? levelFor(payload.projectEvidence?.length || 0) : null,
initialProjects: payload.role === "artist" ? (payload.projectEvidence?.length || 0) : undefined,
bankName: payload.role === "artist" ? payload.bankName || "" : "",
bankAccountNumber:
payload.role === "artist" ? payload.bankAccountNumber || "" : "",
};

if (newUser.role === "artist") await savePreviewEvidence(newUser.id, payload.projectEvidence || []);
const nextUsers = [...users, newUser];
saveUsers(nextUsers);

const session = {
token: "mock-token-" + newUser.id,
user: removePassword(newUser),
};

saveSession(session);
return session;
};

export const getCurrentUser = () => {
const session = localStorage.getItem(SESSION_KEY);
const user = session ? JSON.parse(session).user : null;
return API_BASE_URL ? user : withProgress(user);
};

export const logoutUser = () => {
localStorage.removeItem(SESSION_KEY);
};

export const deleteCurrentUserAccount = async () => {
const session = localStorage.getItem(SESSION_KEY)

if (!session) {
throw new Error("Tidak ada akun yang sedang login")
}

const parsedSession = JSON.parse(session)
const currentUser = parsedSession.user

if (API_BASE_URL) {
await request("/auth/me", {
method: "DELETE",
headers: {
Authorization: "Bearer " + parsedSession.token,
},
})

localStorage.removeItem(SESSION_KEY)
return true

}

const users = getStoredUsers()

const updatedUsers = users.filter(
(user) => user.id !== currentUser.id
)

saveUsers(updatedUsers)
localStorage.removeItem(SESSION_KEY)

return true
}

export const resetMockAuthData = () => {
localStorage.removeItem(USERS_KEY);
localStorage.removeItem(SESSION_KEY);
};

export async function saveProfileDetails(fields) {
const session = JSON.parse(localStorage.getItem(SESSION_KEY));
if (!session?.user) throw new Error("Silakan login kembali.");

const phone = normalizeWhatsApp(fields.phone);
if (!phone) throw new Error("Masukkan nomor WhatsApp Indonesia yang valid.");
const changes = { phone };
const previous = normalizeUsername(session.user.username);
const next = fields.username == null ? previous : normalizeUsername(fields.username);
if (next !== previous) {
  if (!canEditUsername) throw new Error("Perubahan username menunggu integrasi backend.");
  const problem = usernameError(fields.username);
  if (problem) throw new Error(problem);
  changes.username = next;
}
if (session.user.role === "artist") {
changes.bankName = fields.bankName.trim();
changes.bankAccount = fields.bankAccount.trim();
}

let user;
if (API_BASE_URL) {
const result = await request("/auth/me", {
method: "PATCH",
headers: {
"Content-Type": "application/json",
Authorization: "Bearer " + session.token,
},
body: JSON.stringify(changes),
});
user = result.user;
if (changes.username && normalizeUsername(user?.username) !== changes.username) {
  throw new Error("Server belum mengonfirmasi perubahan username. Periksa ulang profilmu.");
}
} else {
const users = getStoredUsers();
const index = users.findIndex((account) => account.id === session.user.id);
if (index < 0) throw new Error("Akun tidak ditemukan.");
if (changes.username && previewNameTaken(users, changes.username, session.user.id)) {
  throw new Error("Username sudah digunakan. Pilih username lain.");
}
if (changes.username) {
  changes.previousUsernames = [...new Set(previewNames(users[index]))];
}
users[index] = { ...users[index], ...changes };
if (changes.bankAccount) users[index].bankAccountNumber = changes.bankAccount;
saveUsers(users);
user = removePassword(users[index]);
}
if (!user || JSON.parse(localStorage.getItem(SESSION_KEY))?.token !== session.token) {
throw new Error("Sesi berubah. Buka kembali profilmu.");
}
saveSession({ ...session, user });
return user;
}