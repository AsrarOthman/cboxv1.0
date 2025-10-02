import React from 'react';
import CreateFolder from './components/CreateFolder';
import SearchFolder from './components/SearchFolder';

export default function App(){
  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h1>Folder Upload App</h1>
      <CreateFolder />
      <SearchFolder/>
    </div>
  );
}