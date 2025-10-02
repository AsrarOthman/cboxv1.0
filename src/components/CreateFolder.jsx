import React, { useState } from "react";
const API_CBOX = import.meta.env.VITE_API_BASE_URL;

export default function CreateFolder() {
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("1");
  const [password, setPassword] = useState("");
  const [files, setFiles] = useState([]);
  const [result, setResult] = useState(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  async function handleCreate(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", name);
    fd.append("duration", duration);
    if (password) fd.append("password", password);
    for (const f of files) fd.append("files", f);

const res = await fetch(`${API_CBOX}/api/folders`, {
  method: 'POST',
  body: fd,
});
    const j = await res.json();
    if (res.ok) setResult(j);
    else alert(JSON.stringify(j));
  }

  async function handleSearch() {
    if (!query) return setSearchResults([]);
   const r = await fetch(`${API_CBOX}/api/folders/search?q=${encodeURIComponent(query)}`);
    const js = await r.json();
    setSearchResults(js);
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Create Folder</h2>
      <form onSubmit={handleCreate} style={{ marginBottom: 24 }}>
        <div>
          <label>Folder name</label>
          <br />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label>Duration</label>
          <br />
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            <option value="1">1 minute</option>
            <option value="5">5 minutes</option>
            <option value="10">10 minutes</option>
            <option value="30">30 minutes</option>
          </select>
        </div>

        <div>
          <label>Password (optional)</label>
          <br />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div>
          <label>Upload files</label>
          <br />
          <input
            type="file"
            multiple
            onChange={(e) => setFiles([...e.target.files])}
          />
        </div>

        <button type="submit" style={{ marginTop: 12 }}>
          Create
        </button>
      </form>

      {result && (
        <div style={{ marginBottom: 24 }}>
          <h3>Created Folder:</h3>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}

    
    </div>
  );
}
