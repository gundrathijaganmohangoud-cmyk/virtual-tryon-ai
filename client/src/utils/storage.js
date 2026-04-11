// Safe storage utility that handles tracking prevention blocking

export const SafeStorage = {
  getToken: () => {
    try {
      return localStorage.getItem('token');
    } catch (error) {
      console.warn('localStorage access blocked, trying sessionStorage:', error);
      try {
        return sessionStorage.getItem('token');
      } catch (e) {
        console.warn('sessionStorage also blocked');
        return null;
      }
    }
  },

  setToken: (token) => {
    try {
      localStorage.setItem('token', token);
    } catch (error) {
      console.warn('localStorage blocked, using sessionStorage:', error);
      try {
        sessionStorage.setItem('token', token);
      } catch (e) {
        console.warn('sessionStorage also blocked');
      }
    }
  },

  removeToken: () => {
    try {
      localStorage.removeItem('token');
    } catch (error) {
      console.warn('localStorage access blocked');
    }
    try {
      sessionStorage.removeItem('token');
    } catch (error) {
      console.warn('sessionStorage access blocked');
    }
  },

  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      try {
        return sessionStorage.getItem(key);
      } catch (e) {
        return null;
      }
    }
  },

  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      try {
        sessionStorage.setItem(key, value);
      } catch (e) {
        console.warn(`Could not store ${key}`);
      }
    }
  },

  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('localStorage access blocked');
    }
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.warn('sessionStorage access blocked');
    }
  },
};
