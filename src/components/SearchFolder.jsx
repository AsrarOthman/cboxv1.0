import React, { useState } from "react";
const API_CBOX = import.meta.env.VITE_API_BASE_URL;

export default function SearchFolder() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [password, setPassword] = useState("");
  const [folderDetails, setFolderDetails] = useState(null);
  const [error, setError] = useState("");

  // search folder
  const handleSearch = async () => {
    try {
      const res = await fetch(`${API_CBOX}/api/folders/search?q=${query}`);

      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
    }
  };

  // access folder
  const handleAccess = async () => {
    if (!selected) return;
    try {
      const res = await fetch(`${API_CBOX}/api/folders/${selected.id}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok) {
        setFolderDetails(data);
        setError("");
      } else {
        setError(data.error || "Access denied");
      }
    } catch (err) {
      console.error(err);
      setError("Server error");
    }
  };

  return (
    <div>
      <h2>Search Folder</h2>
      <div style={{ marginBottom: 12 }}>
        <input
          placeholder="Search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button onClick={handleSearch}>Search</button>
      </div>

      {/* search results */}
      <ul>
        {results.map((f) => (
          <li key={f.id}>
            {f.name} (expires: {new Date(f.expires_at).toLocaleString()})
            <button
              onClick={() => {
                setSelected(f);
                setFolderDetails(null);
              }}
            >
              Open
            </button>
          </li>
        ))}
      </ul>

      {/* access form */}
      {selected && !folderDetails && (
        <div style={{ marginTop: 20 }}>
          <h3>Access Folder: {selected.name}</h3>
          <input
            type="password"
            placeholder="Password (if any)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button onClick={handleAccess}>Enter</button>
          {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
      )}

      {/* folder details */}
      {folderDetails && (
        <div style={{ marginTop: 20 }}>
          <h3>Files in {folderDetails.name}</h3>
          <ul>
            {folderDetails.files.map((file) => (
              <li key={file.id}>
                <a href={`${API_CBOX}${file.url}`} download>
                  {file.original_name} ({Math.round(file.size / 1024)} KB)
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
