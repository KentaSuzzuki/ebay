import React, { useState, useRef, useEffect, useCallback } from 'react';

const VisualEditor = ({ template, listingData, onBack }) => {
  const [elements, setElements] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);

  const initializeElementsFromTemplate = useCallback(() => {
    // For now, create basic elements based on the template
    // In a more advanced version, we could parse the HTML and create editable elements
    const initialElements = [
      {
        id: 1,
        type: 'text',
        content: listingData.productName || 'Your Product Name',
        style: {
          fontSize: '2.5em',
          fontWeight: 'bold',
          color: '#007185',
          textAlign: 'center',
          margin: '20px 0'
        },
        position: { x: 50, y: 50 }
      },
      {
        id: 2,
        type: 'text',
        content: `Price: $${listingData.price || 'XX.XX'}`,
        style: {
          fontSize: '1.5em',
          color: '#333',
          backgroundColor: '#f8f9fa',
          padding: '10px 20px',
          borderRadius: '5px',
          margin: '10px 0'
        },
        position: { x: 50, y: 150 }
      }
    ];
    setElements(initialElements);
  }, [listingData.productName, listingData.price]);

  useEffect(() => {
    if (template && template.html && !isInitialized) {
      // Parse the template HTML and create editable elements
      initializeElementsFromTemplate();
      setIsInitialized(true);
    }
  }, [template, isInitialized, initializeElementsFromTemplate]);

  const [selectedElement, setSelectedElement] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showCode, setShowCode] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const fileInputRef = useRef(null);

  const addElement = (type) => {
    const newElement = {
      id: Date.now(),
      type,
      content: type === 'text' ? 'New Text Element' : '',
      style: {
        fontSize: type === 'text' ? '1.2em' : 'auto',
        color: '#333',
        backgroundColor: type === 'box' ? '#f8f9fa' : 'transparent',
        padding: '10px',
        border: type === 'box' ? '2px solid #007185' : 'none',
        borderRadius: '5px',
        margin: '5px'
      },
      position: { x: 100, y: 200 + elements.length * 50 }
    };
    setElements([...elements, newElement]);
    setSelectedElement(newElement.id);
  };

  const updateElement = (id, updates) => {
    setElements(elements.map(el => 
      el.id === id ? { ...el, ...updates } : el
    ));
  };

  const deleteElement = (id) => {
    setElements(elements.filter(el => el.id !== id));
    if (selectedElement === id) {
      setSelectedElement(null);
    }
  };

  const handleMouseDown = (e, element) => {
    e.preventDefault();
    setSelectedElement(element.id);
    setIsDragging(true);
    
    const rect = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !selectedElement) return;
    
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    
    updateElement(selectedElement, {
      position: {
        x: e.clientX - rect.left - dragOffset.x,
        y: e.clientY - rect.top - dragOffset.y
      }
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const generateHTML = () => {
    const htmlElements = elements.map(el => {
      const styleString = Object.entries(el.style)
        .map(([key, value]) => `${key.replace(/([A-Z])/g, '-$1').toLowerCase()}: ${value}`)
        .join('; ');
      
      const positionStyle = `position: absolute; left: ${el.position.x}px; top: ${el.position.y}px;`;
      
      if (el.type === 'image') {
        return `<img src="${el.content}" style="${styleString}; ${positionStyle}" alt="Product Image" />`;
      }
      
      return `<div style="${styleString}; ${positionStyle}">${el.content}</div>`;
    }).join('\n');
    
    return `<div style="position: relative; min-height: 400px; background: white; padding: 20px;">\n${htmlElements}\n</div>`;
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newElement = {
          id: Date.now(),
          type: 'image',
          content: event.target.result,
          style: {
            width: '200px',
            height: 'auto',
            border: '2px solid #ddd',
            borderRadius: '5px'
          },
          position: { x: 100, y: 300 }
        };
        setElements([...elements, newElement]);
        setSelectedElement(newElement.id);
      };
      reader.readAsDataURL(file);
    }
  };

  const selectedEl = elements.find(el => el.id === selectedElement);

  return (
    <div className="visual-editor">
      <div className="editor-header">
        <button onClick={onBack} className="btn btn-back">← Back to Templates</button>
        <h2>Visual Editor</h2>
        <div className="editor-actions">
          <button 
            onClick={() => setShowCode(!showCode)}
            className="btn btn-secondary"
          >
            {showCode ? 'Hide Code' : 'Show Code'}
          </button>
          <button 
            onClick={() => {
              const html = generateHTML();
              navigator.clipboard.writeText(html);
              alert('HTML code copied to clipboard!');
            }}
            className="btn"
          >
            Export HTML
          </button>
        </div>
      </div>

      <div className="editor-container">
        <div className="editor-sidebar">
          <h3>Add Elements</h3>
          <div className="element-buttons">
            <button 
              onClick={() => addElement('text')}
              className="btn btn-secondary"
            >
              Add Text
            </button>
            <button 
              onClick={() => addElement('box')}
              className="btn btn-secondary"
            >
              Add Box
            </button>
            <button 
              onClick={() => fileInputRef.current.click()}
              className="btn btn-secondary"
            >
              Add Image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </div>

          {selectedEl && (
            <div className="element-properties">
              <h3>Edit Properties</h3>
              
              {selectedEl.type === 'text' && (
                <div className="form-group">
                  <label>Text Content:</label>
                  <textarea
                    value={selectedEl.content}
                    onChange={(e) => updateElement(selectedEl.id, { content: e.target.value })}
                    rows="3"
                  />
                </div>
              )}

              <div className="form-group">
                <label>Font Size:</label>
                <input
                  type="text"
                  value={selectedEl.style.fontSize}
                  onChange={(e) => updateElement(selectedEl.id, { 
                    style: { ...selectedEl.style, fontSize: e.target.value }
                  })}
                />
              </div>

              <div className="form-group">
                <label>Color:</label>
                <input
                  type="color"
                  value={selectedEl.style.color}
                  onChange={(e) => updateElement(selectedEl.id, { 
                    style: { ...selectedEl.style, color: e.target.value }
                  })}
                />
              </div>

              <div className="form-group">
                <label>Background Color:</label>
                <input
                  type="color"
                  value={selectedEl.style.backgroundColor || '#ffffff'}
                  onChange={(e) => updateElement(selectedEl.id, { 
                    style: { ...selectedEl.style, backgroundColor: e.target.value }
                  })}
                />
              </div>

              <button 
                onClick={() => deleteElement(selectedEl.id)}
                className="btn btn-secondary"
                style={{ backgroundColor: '#dc3545' }}
              >
                Delete Element
              </button>
            </div>
          )}
        </div>

        <div className="editor-canvas-container">
          <div className="canvas-header">
            <h3>Preview</h3>
            <p>Click and drag elements to move them around</p>
          </div>
          
          <div className="canvas-tabs">
            <button 
              className={`canvas-tab ${!showTemplatePreview ? 'active' : ''}`}
              onClick={() => setShowTemplatePreview(false)}
            >
              Visual Editor
            </button>
            <button 
              className={`canvas-tab ${showTemplatePreview ? 'active' : ''}`}
              onClick={() => setShowTemplatePreview(true)}
            >
              Template Preview
            </button>
          </div>

          {!showTemplatePreview ? (
            <div 
              className="editor-canvas"
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {elements.map(el => (
                <div
                  key={el.id}
                  className={`canvas-element ${selectedElement === el.id ? 'selected' : ''}`}
                  style={{
                    ...el.style,
                    position: 'absolute',
                    left: el.position.x,
                    top: el.position.y,
                    cursor: 'move'
                  }}
                  onMouseDown={(e) => handleMouseDown(e, el)}
                  onClick={() => setSelectedElement(el.id)}
                >
                  {el.type === 'image' ? (
                    <img src={el.content} alt="Uploaded" style={{ width: '100%', height: 'auto' }} />
                  ) : (
                    el.content
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="template-preview-container">
              <div 
                className="template-preview-content"
                dangerouslySetInnerHTML={{ __html: template?.html || '' }}
              />
            </div>
          )}

          {showCode && (
            <div className="code-preview">
              <h3>Generated HTML Code</h3>
              <textarea
                value={generateHTML()}
                readOnly
                rows="15"
                style={{ width: '100%', fontFamily: 'monospace', fontSize: '12px' }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisualEditor;
