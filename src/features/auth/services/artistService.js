const API_BASE_URL = import.meta.env.VITE_API_URL;

const getToken = () => {
  const session = localStorage.getItem('pickarya_session');
  return session ? JSON.parse(session).token : null;
};

export const getArtists = async () => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists`);
  return res.json();
};

export const getArtistById = async (id) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${id}`);
  return res.json();
};

export const getArtistByUserId = async (userId) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/user/${userId}`);
  if (!res.ok) return null;
  return res.json();
};

export const uploadPortfolio = async (artistId, portfolioData) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/portfolio`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`
    },
    body: JSON.stringify(portfolioData)
  });
  if (!res.ok) throw new Error("Portofolio belum tersimpan. Coba lagi.")
  return res.json();
};

export const publishPortfolio = async (artistId) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/publish`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  });
  if (!res.ok) throw new Error("Publikasi gagal. Coba lagi.")
  return res.json();
};

export const unpublishPortfolio = async (artistId) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/unpublish`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  });
  return res.json();
};

export const clearPortfolio = async (artistId) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/clear`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  });
  return res.json();
};

export const updateProfilePhoto = async (artistId, profilePhotoUrl) => {
  if (!API_BASE_URL) return null;

  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/photo`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`
    },
    body: JSON.stringify({ profilePhotoUrl })
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || "Foto profil gagal disimpan di server.");
  }
  return res.json();
};

export const setAcceptingOrders = async (artistId, acceptingOrders) => {
  if (!API_BASE_URL) return null;
  const res = await fetch(`${API_BASE_URL}/artists/${artistId}/accepting`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`
    },
    body: JSON.stringify({ acceptingOrders })
  });
  if (!res.ok) throw new Error("Status penerimaan pesanan gagal diubah. Coba lagi.")
  return res.json();
};