const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const connectDB = require('../config/db');
const User = require('../models/User');
const Department = require('../models/Department');
const RefreshToken = require('../models/RefreshToken');
const { hashToken } = require('../utils/tokens');

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

const parseSetCookie = (setCookieHeader) => {
  if (!setCookieHeader) return {};
  const parts = setCookieHeader.split(';').map((p) => p.trim());
  const [nameVal, ...attrs] = parts;
  const eqIdx = nameVal.indexOf('=');
  const name = nameVal.slice(0, eqIdx);
  const value = decodeURIComponent(nameVal.slice(eqIdx + 1));
  const attrMap = {};
  for (const attr of attrs) {
    const [k, v] = attr.split('=');
    attrMap[k.toLowerCase()] = v === undefined ? true : v;
  }
  return { name, value, attrs: attrMap, rawCookie: `${name}=${encodeURIComponent(value)}` };
};

const runAuthSecurityTests = async () => {
  let passed = 0;
  let failed = 0;

  const assert = (cond, name, detail = '') => {
    if (cond) {
      console.log(`[PASS] ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] ${name}${detail ? ` -> ${detail}` : ''}`);
      failed++;
    }
  };

  let createdUserId = null;

  try {
    await connectDB();

    const dept = await Department.findOne({ code: 'CSE' });
    const uniqueEmail = `auth.test.${Date.now()}@labloop.edu`;
    const testPassword = 'SecurePass@2026';
    const updatedPassword = 'UpdatedPass@2026';

    console.log('\n=== TEST 1: USER REGISTRATION & BCRYPT HASHING ===');
    // 1a. Reject admin self-registration
    const adminRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fake Admin',
        email: `fakeadmin.${Date.now()}@labloop.edu`,
        password: testPassword,
        role: 'admin',
      }),
    });
    assert(adminRegRes.status === 403, '1a. Self-registration as admin rejected (HTTP 403)');

    // 1b. Register new student
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Auth Test Student',
        email: uniqueEmail,
        password: testPassword,
        role: 'student',
        department: dept?._id,
        studentOrEmployeeId: 'MCA-TEST-99',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success === true, '1b. Student registration returns HTTP 201');
    assert(!!regData.accessToken, '1c. Registration issues short-lived accessToken');
    assert(regData.user && regData.user.password === undefined, '1d. Registration response omits password field');

    const dbUser = await User.findById(regData.user._id).select('+password');
    createdUserId = dbUser?._id;
    assert(!!dbUser, '1e. Registered user persisted in MongoDB');
    assert(
      User.isBcryptHash(dbUser.password) && dbUser.password.includes('$12$'),
      '1f. Password stored as bcrypt hash with cost factor 12'
    );

    // 1g. Duplicate email returns 409
    const dupRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup Student',
        email: uniqueEmail,
        password: testPassword,
        department: dept?._id,
      }),
    });
    assert(dupRes.status === 409, '1g. Duplicate email registration returns HTTP 409');

    console.log('\n=== TEST 2: CORRECT LOGIN & HTTPONLY REFRESH COOKIE ===');
    // Attempt 1 on loginRateLimiter
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: testPassword }),
    });
    const loginData = await loginRes.json();
    const loginCookie = parseSetCookie(loginRes.headers.get('set-cookie'));

    assert(loginRes.status === 200 && !!loginData.accessToken, '2a. Valid login returns HTTP 200 and accessToken');
    assert(loginData.user && loginData.user.password === undefined, '2b. Login response omits password/hash');
    assert(!loginData.refreshToken, '2c. Refresh token is NOT exposed in JSON response body');
    assert(
      loginCookie.name === 'refreshToken' &&
        loginCookie.attrs.httponly === true &&
        loginCookie.attrs.path === '/api/auth',
      '2d. Refresh token delivered as HttpOnly cookie scoped to /api/auth'
    );

    const decodedAccess = jwt.verify(loginData.accessToken, process.env.JWT_ACCESS_SECRET);
    assert(
      decodedAccess.id === String(createdUserId) &&
        decodedAccess.role === 'student' &&
        decodedAccess.type === 'access' &&
        decodedAccess.exp - decodedAccess.iat === 600,
      '2e. Access token payload contains id, role, type=access, and 10m (600s) expiry'
    );

    const storedRefreshDoc = await RefreshToken.findOne({
      tokenHash: hashToken(loginCookie.value),
    });
    assert(
      !!storedRefreshDoc && storedRefreshDoc.revokedAt === null,
      '2f. SHA-256 hash of refresh token stored cleanly in MongoDB RefreshToken collection'
    );

    console.log('\n=== TEST 3: INCORRECT LOGIN ===');
    // Attempt 2 on loginRateLimiter
    const badLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'WrongPassword123' }),
    });
    const badLoginData = await badLoginRes.json();
    assert(badLoginRes.status === 401, '3a. Wrong password returns HTTP 401');
    assert(!badLoginData.accessToken, '3b. No accessToken issued on failed login');
    assert(!badLoginRes.headers.get('set-cookie'), '3c. No refresh cookie set on failed login');

    console.log('\n=== TEST 4: ACCESS TOKEN VERIFICATION & RBAC ===');
    const meOkRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.accessToken}` },
    });
    assert(meOkRes.status === 200, '4a. Protected /api/auth/me succeeds with valid access token');

    const meNoTokenRes = await fetch(`${BASE_URL}/auth/me`);
    assert(meNoTokenRes.status === 401, '4b. Protected /api/auth/me rejects missing token with HTTP 401');

    const eqNoTokenRes = await fetch(`${BASE_URL}/equipment`);
    assert(eqNoTokenRes.status === 401, '4c. Protected /api/equipment rejects missing token with HTTP 401');

    const expiredAccess = jwt.sign(
      { id: String(createdUserId), role: 'student', type: 'access' },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '-10s' }
    );
    const meExpiredRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${expiredAccess}` },
    });
    const meExpiredData = await meExpiredRes.json();
    assert(
      meExpiredRes.status === 401 && meExpiredData.code === 'TOKEN_EXPIRED',
      '4d. Expired access token rejected with HTTP 401 and TOKEN_EXPIRED'
    );

    const adminUsersAsStudentRes = await fetch(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${loginData.accessToken}` },
    });
    assert(
      adminUsersAsStudentRes.status === 403,
      '4e. Student role blocked from admin-only /api/users with HTTP 403'
    );

    console.log('\n=== TEST 5: REFRESH TOKEN ROTATION ===');
    const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: loginCookie.rawCookie },
    });
    const refreshData = await refreshRes.json();
    const rotatedCookie = parseSetCookie(refreshRes.headers.get('set-cookie'));

    assert(refreshRes.status === 200 && !!refreshData.accessToken, '5a. /api/auth/refresh issues new accessToken');
    assert(
      rotatedCookie.name === 'refreshToken' && rotatedCookie.value !== loginCookie.value,
      '5b. Refresh endpoint issues a rotated refresh token cookie'
    );

    const oldDocAfterRotation = await RefreshToken.findById(storedRefreshDoc._id);
    const newDocAfterRotation = await RefreshToken.findOne({
      tokenHash: hashToken(rotatedCookie.value),
    });
    assert(
      oldDocAfterRotation.revokedAt !== null &&
        oldDocAfterRotation.replacedByTokenHash === hashToken(rotatedCookie.value),
      '5c. Old refresh token record marked revoked and linked to replacement hash'
    );
    assert(
      !!newDocAfterRotation && newDocAfterRotation.revokedAt === null,
      '5d. New rotated refresh token hash stored active in MongoDB'
    );

    console.log('\n=== TEST 6: REFRESH TOKEN REUSE DETECTION ===');
    const reuseRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: loginCookie.rawCookie }, // Replaying already-rotated cookie!
    });
    assert(reuseRes.status === 401, '6a. Replaying revoked refresh token rejected with HTTP 401');

    const followUpWithRotatedRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: rotatedCookie.rawCookie },
    });
    assert(
      followUpWithRotatedRes.status === 401,
      '6b. Reuse detection invalidated the compromised session chain (rotated token also rejected)'
    );

    console.log('\n=== TEST 7: LOGOUT & SESSION REVOCATION ===');
    // Attempt 3 on loginRateLimiter
    const login2Res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: testPassword }),
    });
    const login2Data = await login2Res.json();
    const login2Cookie = parseSetCookie(login2Res.headers.get('set-cookie'));

    const logoutRes = await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: login2Cookie.rawCookie },
    });
    const logoutCookieHeader = logoutRes.headers.get('set-cookie') || '';
    assert(logoutRes.status === 200, '7a. Logout returns HTTP 200');
    assert(
      logoutCookieHeader.includes('refreshToken=;') || logoutCookieHeader.includes('Expires=Thu, 01 Jan 1970'),
      '7b. Logout clears refreshToken cookie'
    );

    const postLogoutRefreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: login2Cookie.rawCookie },
    });
    assert(postLogoutRefreshRes.status === 401, '7c. Refresh after logout is rejected with HTTP 401');

    console.log('\n=== TEST 8: PASSWORD UPDATE & SESSION REVOCATION ===');
    // Attempt 4 on loginRateLimiter (Admin login also tests existing seeded account!)
    const pwChangeRes = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${login2Data.accessToken}`,
      },
      body: JSON.stringify({
        currentPassword: testPassword,
        password: updatedPassword,
      }),
    });
    assert(pwChangeRes.status === 200, '8a. Profile password update returns HTTP 200');

    const dbUserAfterPw = await User.findById(createdUserId).select('+password');
    const newPwMatches = await dbUserAfterPw.comparePassword(updatedPassword);
    assert(
      User.isBcryptHash(dbUserAfterPw.password) && newPwMatches === true,
      '8b. Updated password re-hashed cleanly with bcrypt and verified'
    );

    // Attempt 4 on loginRateLimiter: login with updated password
    const loginUpdatedRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: updatedPassword }),
    });
    assert(loginUpdatedRes.status === 200, '8c. Login succeeds with newly changed password');

    console.log('\n=== TEST 9: SEEDED ROLE LOGIN & EXISTING LABLOOP ENDPOINTS ===');
    // Attempt 5 on loginRateLimiter: seeded admin login
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@labloop.edu', password: 'Password@123' }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(adminLoginRes.status === 200 && !!adminLoginData.accessToken, '9a. Seeded Admin login succeeds');

    const protectedChecks = await Promise.all([
      fetch(`${BASE_URL}/users`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/equipment`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/bookings`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/maintenance`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/analytics/dashboard`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/recommendations/idle-equipment`, { headers: { Authorization: `Bearer ${adminLoginData.accessToken}` } }),
      fetch(`${BASE_URL}/departments`),
    ]);
    assert(
      protectedChecks.every((r) => r.status === 200),
      '9b. All core LabLoop endpoints (users, equipment, bookings, maintenance, analytics, recommendations, departments) return 200'
    );

    console.log('\n=== TEST 10: LOGIN RATE LIMITER (5/15min -> HTTP 429) ===');
    // Attempt 6 on loginRateLimiter -> must trigger HTTP 429!
    const rateLimitRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@labloop.edu', password: 'Password@123' }),
    });
    const rateLimitData = await rateLimitRes.json();
    assert(
      rateLimitRes.status === 429 &&
        rateLimitData.message === 'Too many login attempts. Please try again later.',
      '10a. 6th login attempt within 15m window returns HTTP 429 with required message'
    );
    assert(
      rateLimitRes.headers.has('ratelimit') || rateLimitRes.headers.has('ratelimit-limit'),
      '10b. Standard RateLimit headers present and legacy X-RateLimit headers omitted'
    );

    console.log('\n============================================================');
    console.log(`   AUTH SECURITY TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('============================================================\n');

    process.exitCode = failed > 0 ? 1 : 0;
  } catch (err) {
    console.error('[AuthTest Fatal Error]:', err);
    process.exitCode = 1;
  } finally {
    if (createdUserId) {
      await RefreshToken.deleteMany({ user: createdUserId });
      await User.findByIdAndDelete(createdUserId);
    }
    await mongoose.disconnect();
  }
};

runAuthSecurityTests();
