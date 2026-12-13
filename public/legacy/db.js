/* CureSync MongoDB bridge. Keeps the existing synchronous storage interface. */
(function (window) {
  "use strict";
  var API = "/api/db", snapshot = {};

  function request(method, path, body) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, API + path, false);
    xhr.setRequestHeader("Content-Type", "application/json");
    if (method === "DELETE" && path === "/all") xhr.setRequestHeader("X-CureSync-Confirm", "DELETE-ALL-RECORDS");
    try { xhr.send(body === undefined ? null : JSON.stringify(body)); }
    catch (_) { throw new Error("Cannot reach CureSync. Start MongoDB and run npm start inside the backend folder."); }
    if (xhr.status < 200 || xhr.status >= 300) {
      var message = "Database request failed (" + xhr.status + ").";
      try { message = JSON.parse(xhr.responseText).error || message; } catch (_) {}
      throw new Error(message);
    }
    return xhr.responseText ? JSON.parse(xhr.responseText) : null;
  }
// function is used to notify other open CureSync pages 
// whenever data changes in the database.
  function emit(key, oldValue, newValue) {
    try {
      window.dispatchEvent(new StorageEvent("storage", {
        key: key, oldValue: oldValue, newValue: newValue,
        url: location.href, storageArea: null //bcz we are using mongodb not localstorage
      }));
    } catch (_) { window.dispatchEvent(new Event("curesync-db-change")); }
  }

  // One-time import of existing browser data. Login identity is never imported.
  try {
    var old = {};
    for (var i = 0; i < window.localStorage.length; i++) {
      var key = window.localStorage.key(i);
      if (key && key !== "loggedInUser") old[key] = window.localStorage.getItem(key);
    }
    if (Object.keys(old).length) {
      request("POST", "/bootstrap", old);
      Object.keys(old).forEach(function (key) { window.localStorage.removeItem(key); });
    }
    snapshot = request("GET", "/snapshot").data || {};
  } catch (error) {
    console.error(error);
    alert("CureSync cannot connect to MongoDB. Start MongoDB, run npm start inside the backend folder, and open the Vite frontend.");
    throw error;
  }

  var db = {
    getItem: function (key) {
      key = String(key);
      return Object.prototype.hasOwnProperty.call(snapshot, key) ? snapshot[key] : null;
    },
    setItem: function (key, value) {
      key = String(key); value = String(value);
      var oldValue = this.getItem(key);
      request("PUT", "/item/" + encodeURIComponent(key), { value: value });
      snapshot[key] = value;
      emit(key, oldValue, value);
    },
    removeItem: function (key) {
      key = String(key);
      var oldValue = this.getItem(key);
      request("DELETE", "/item/" + encodeURIComponent(key));
      delete snapshot[key];
      emit(key, oldValue, null);
    },
    key: function (index) { return Object.keys(snapshot)[index] || null; },
    clear: function () {
      request("DELETE", "/all"); snapshot = {}; emit(null, null, null);
    },
    refresh: function () {
      snapshot = request("GET", "/snapshot").data || {};
      return snapshot;
    }
  };

  Object.defineProperty(db, "length", { get: function () { return Object.keys(snapshot).length; } });
  window.CureSyncDB = db;

  // Keep the existing live-refresh behaviour for other open CureSync pages.
  window.setInterval(function () {
    try {
      var before = snapshot;
      var after = request("GET", "/snapshot").data || {};
      var keys = new Set(Object.keys(before).concat(Object.keys(after)));
      keys.forEach(function (key) {
        var oldValue = Object.prototype.hasOwnProperty.call(before, key) ? before[key] : null;
        var newValue = Object.prototype.hasOwnProperty.call(after, key) ? after[key] : null;
        if (oldValue !== newValue) emit(key, oldValue, newValue);
      });
      snapshot = after;
    } catch (error) {
      console.warn("CureSync MongoDB refresh failed:", error.message);
    }
  }, 4000);
})(window);
