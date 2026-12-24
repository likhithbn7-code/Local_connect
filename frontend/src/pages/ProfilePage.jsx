import { useEffect, useState } from 'react';
import { authApi, profileApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ProfilePage() {
  const { user, providerProfile, setUser, setProviderProfile, updateSessionToken } = useAuth();

  const [accountForm, setAccountForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [accountMsg, setAccountMsg] = useState({ type: '', text: '' });
  const [savingAccount, setSavingAccount] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [bizForm, setBizForm] = useState({
    businessName: '',
    bio: '',
    experienceYears: '0',
    serviceArea: '',
    city: '',
    state: '',
    postalCode: '',
    lng: '',
    lat: '',
    isAvailable: true,
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    startHour: '09:00',
    endHour: '18:00',
  });
  const [bizMsg, setBizMsg] = useState({ type: '', text: '' });
  const [savingBiz, setSavingBiz] = useState(false);

  useEffect(() => {
    if (user) {
      setAccountForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (providerProfile) {
      const coords = providerProfile.location?.coordinates || [];
      setBizForm({
        businessName: providerProfile.businessName || '',
        bio: providerProfile.bio || '',
        experienceYears: String(providerProfile.experienceYears ?? 0),
        serviceArea: providerProfile.serviceArea || '',
        city: providerProfile.address?.city || '',
        state: providerProfile.address?.state || '',
        postalCode: providerProfile.address?.postalCode || '',
        lng: coords.length === 2 ? String(coords[0]) : '',
        lat: coords.length === 2 ? String(coords[1]) : '',
        isAvailable: providerProfile.availability?.isAvailable ?? true,
        workingDays: providerProfile.availability?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        startHour: providerProfile.availability?.hours?.start || '09:00',
        endHour: providerProfile.availability?.hours?.end || '18:00',
      });
    }
  }, [providerProfile]);

  async function handleAccountSave(e) {
    e.preventDefault();
    setSavingAccount(true);
    setAccountMsg({ type: '', text: '' });
    try {
      const res = await profileApi.updateMe(accountForm);
      setUser(res.data.user);
      setAccountMsg({ type: 'success', text: 'Account profile saved.' });
    } catch (err) {
      setAccountMsg({ type: 'error', text: err.message });
    } finally {
      setSavingAccount(false);
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMsg({ type: '', text: '' });
    try {
      const res = await authApi.changePassword(passwordForm);
      if (res.data?.token) updateSessionToken(res.data.token);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setSavingPassword(false);
    }
  }

  function toggleDay(day) {
    setBizForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day],
    }));
  }

  function handleUseGeolocation() {
    if (!navigator.geolocation) {
      setBizMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    setBizMsg({ type: 'info', text: 'Requesting your location...' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBizForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        setBizMsg({ type: 'success', text: 'Coordinates captured! Click Save Business Profile to store them.' });
      },
      () => {
        setBizMsg({ type: 'error', text: 'Unable to retrieve location. You can enter coordinates manually.' });
      }
    );
  }

  async function handleBizSave(e) {
    e.preventDefault();
    setSavingBiz(true);
    setBizMsg({ type: '', text: '' });

    const payload = {
      businessName: bizForm.businessName.trim(),
      bio: bizForm.bio.trim(),
      experienceYears: Number(bizForm.experienceYears),
      serviceArea: bizForm.serviceArea.trim(),
      address: {
        city: bizForm.city.trim(),
        state: bizForm.state.trim(),
        postalCode: bizForm.postalCode.trim(),
      },
      availability: {
        isAvailable: bizForm.isAvailable,
        workingDays: bizForm.workingDays,
        hours: {
          start: bizForm.startHour,
          end: bizForm.endHour,
        },
      },
    };

    if (bizForm.lng !== '' && bizForm.lat !== '') {
      payload.location = {
        type: 'Point',
        coordinates: [Number(bizForm.lng), Number(bizForm.lat)],
      };
    }

    try {
      const res = await profileApi.updateProvider(payload);
      setProviderProfile(res.data.providerProfile);
      setBizMsg({ type: 'success', text: 'Provider business profile updated.' });
    } catch (err) {
      setBizMsg({ type: 'error', text: err.message });
    } finally {
      setSavingBiz(false);
    }
  }

  return (
    <section className="page-section">
      <div className="container stack-lg" style={{ maxWidth: 940 }}>
        <div className="page-header lc-enter">
          <div>
            <h1>Your Profile</h1>
            <p className="muted">{user?.email}</p>
          </div>
          <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>
            {user?.role} account
          </span>
        </div>

        <div className="grid-2">
          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Account Details</h2>
            <form className="form-grid" onSubmit={handleAccountSave}>
              <Alert
                type={accountMsg.type || 'info'}
                message={accountMsg.text}
                onDismiss={() => setAccountMsg({ type: '', text: '' })}
              />
              <div className="field">
                <label htmlFor="prof-name">Full name</label>
                <input
                  id="prof-name"
                  type="text"
                  className="input"
                  value={accountForm.fullName}
                  onChange={(e) => setAccountForm({ ...accountForm, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="prof-phone">Phone</label>
                <input
                  id="prof-phone"
                  type="tel"
                  className="input"
                  value={accountForm.phone}
                  onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="prof-avatar">Avatar URL (optional)</label>
                <input
                  id="prof-avatar"
                  type="url"
                  className="input"
                  placeholder="https://..."
                  value={accountForm.avatarUrl}
                  onChange={(e) => setAccountForm({ ...accountForm, avatarUrl: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingAccount}>
                {savingAccount ? 'Saving...' : 'Save Account Details'}
              </button>
            </form>
          </div>

          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Change Password</h2>
            <form className="form-grid" onSubmit={handlePasswordSave}>
              <Alert
                type={passwordMsg.type || 'info'}
                message={passwordMsg.text}
                onDismiss={() => setPasswordMsg({ type: '', text: '' })}
              />
              <div className="field">
                <label htmlFor="cur-pw">Current password</label>
                <input
                  id="cur-pw"
                  type="password"
                  className="input"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="new-pw">New password (min 8 characters)</label>
                <input
                  id="new-pw"
                  type="password"
                  className="input"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  required
                  minLength={8}
                />
              </div>
              <button type="submit" className="btn btn-outline" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        {user?.role === 'provider' && (
          <div className="card">
            <div className="row-between" style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: 22 }}>Provider Business Profile &amp; Location</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleUseGeolocation}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  my_location
                </span>
                Use My Location
              </button>
            </div>

            <form className="form-grid" onSubmit={handleBizSave}>
              <Alert
                type={bizMsg.type || 'info'}
                message={bizMsg.text}
                onDismiss={() => setBizMsg({ type: '', text: '' })}
              />

              <div className="form-row">
                <div className="field">
                  <label htmlFor="biz-name">Business name</label>
                  <input
                    id="biz-name"
                    type="text"
                    className="input"
                    value={bizForm.businessName}
                    onChange={(e) => setBizForm({ ...bizForm, businessName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="biz-exp">Years of experience</label>
                  <input
                    id="biz-exp"
                    type="number"
                    min="0"
                    max="60"
                    className="input"
                    value={bizForm.experienceYears}
                    onChange={(e) => setBizForm({ ...bizForm, experienceYears: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="biz-bio">Bio</label>
                <textarea
                  id="biz-bio"
                  className="textarea"
                  placeholder="Tell nearby customers about your trade, certifications, and specialties."
                  value={bizForm.bio}
                  onChange={(e) => setBizForm({ ...bizForm, bio: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="biz-area">Service area / neighborhood</label>
                  <input
                    id="biz-area"
                    type="text"
                    className="input"
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={bizForm.serviceArea}
                    onChange={(e) => setBizForm({ ...bizForm, serviceArea: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="biz-city">City</label>
                  <input
                    id="biz-city"
                    type="text"
                    className="input"
                    value={bizForm.city}
                    onChange={(e) => setBizForm({ ...bizForm, city: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="biz-state">State</label>
                  <input
                    id="biz-state"
                    type="text"
                    className="input"
                    value={bizForm.state}
                    onChange={(e) => setBizForm({ ...bizForm, state: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="biz-zip">Postal code</label>
                  <input
                    id="biz-zip"
                    type="text"
                    className="input"
                    value={bizForm.postalCode}
                    onChange={(e) => setBizForm({ ...bizForm, postalCode: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="biz-lat">Latitude (for map discovery)</label>
                  <input
                    id="biz-lat"
                    type="number"
                    step="any"
                    className="input"
                    placeholder="e.g. 12.9719"
                    value={bizForm.lat}
                    onChange={(e) => setBizForm({ ...bizForm, lat: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="biz-lng">Longitude (for map discovery)</label>
                  <input
                    id="biz-lng"
                    type="number"
                    step="any"
                    className="input"
                    placeholder="e.g. 77.6412"
                    value={bizForm.lng}
                    onChange={(e) => setBizForm({ ...bizForm, lng: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Working days</label>
                <div className="day-chips">
                  {ALL_DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      className={`day-chip ${bizForm.workingDays.includes(day) ? 'selected' : ''}`}
                      onClick={() => toggleDay(day)}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="biz-start">Start hour</label>
                  <input
                    id="biz-start"
                    type="time"
                    className="input"
                    value={bizForm.startHour}
                    onChange={(e) => setBizForm({ ...bizForm, startHour: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="biz-end">End hour</label>
                  <input
                    id="biz-end"
                    type="time"
                    className="input"
                    value={bizForm.endHour}
                    onChange={(e) => setBizForm({ ...bizForm, endHour: e.target.value })}
                  />
                </div>
              </div>

              <label className="row-wrap" style={{ fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bizForm.isAvailable}
                  onChange={(e) => setBizForm({ ...bizForm, isAvailable: e.target.checked })}
                />
                Currently accepting new service requests
              </label>

              <div>
                <button type="submit" className="btn btn-primary" disabled={savingBiz}>
                  {savingBiz ? 'Saving...' : 'Save Business Profile'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
