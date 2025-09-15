import React, { useState, useRef, useEffect, useCallback } from 'react';

const VisualEditor = ({ template, onBack }) => {
  const [selectedElement, setSelectedElement] = useState(null);
  const [elementStyles, setElementStyles] = useState({});
  const [elementTexts, setElementTexts] = useState({});
  const [showCode, setShowCode] = useState(false);
  // Removed unused drag and hover states
  const [showPropertyPanel, setShowPropertyPanel] = useState(false);
  const [propertyPanelPosition, setPropertyPanelPosition] = useState({ x: 0, y: 0 });
  const [showNewSectionPanel, setShowNewSectionPanel] = useState(false);
  const [insertionMode, setInsertionMode] = useState(false);
  const [selectedInsertionPoint, setSelectedInsertionPoint] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const iframeRef = useRef(null);
  const previewRef = useRef(null);

  // Parse the template HTML to extract editable elements
  const parseTemplateElements = (html) => {
    const elements = [];

    // More comprehensive regex patterns to catch all elements
    const elementPatterns = [
      { pattern: /<h1[^>]*>(.*?)<\/h1>/gi, type: 'h1', name: 'Header Title' },
      { pattern: /<h3[^>]*>(.*?)<\/h3>/gi, type: 'h3', name: 'Section Title' },
      { pattern: /<p[^>]*>(.*?)<\/p>/gi, type: 'p', name: 'Text Content' },
      { pattern: /<ul[^>]*>(.*?)<\/ul>/gi, type: 'ul', name: 'List Content' },
      { pattern: /<li[^>]*>(.*?)<\/li>/gi, type: 'li', name: 'List Item' },
      { pattern: /<img[^>]*>/gi, type: 'img', name: 'Image' },
      { pattern: /<div[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)<\/div>/gi, type: 'div', name: 'Title' },
      { pattern: /<div[^>]*class="[^"]*text[^"]*"[^>]*>(.*?)<\/div>/gi, type: 'div', name: 'Text' }
    ];

    elementPatterns.forEach(({ pattern, type, name }, typeIndex) => {
      let match;
      let index = 0;
      while ((match = pattern.exec(html)) !== null) {
        let cleanText;
        if (type === 'ul') {
          cleanText = match[1].replace(/<li[^>]*>/g, '• ').replace(/<\/li>/g, '\n').replace(/<[^>]*>/g, '').trim();
        } else if (type === 'img') {
          const srcMatch = match[0].match(/src="([^"]*)"/);
          const altMatch = match[0].match(/alt="([^"]*)"/);
          cleanText = srcMatch ? srcMatch[1] : (altMatch ? altMatch[1] : 'Image');
        } else {
          cleanText = match[1].replace(/<[^>]*>/g, '').trim();
        }
        if (cleanText && cleanText.length > 0) {
          const id = `${type}_${index}`;
          elements.push({
            id,
            type,
            name: `${name} ${index + 1}`,
            text: cleanText,
            originalText: match[1],
            fullMatch: match[0],
            index: typeIndex * 100 + index,
            selector: `${type}:nth-of-type(${index + 1})`
          });
          index++;
        }
      }
    });

    // Sort elements by their position in the HTML
    elements.sort((a, b) => a.index - b.index);

    return elements;
  };

  const [editableElements, setEditableElements] = useState(() => {
    const elements = parseTemplateElements(template.html);
    console.log('Parsed elements:', elements);
    console.log('Template HTML:', template.html);
    return elements;
  });


  // Handle clicking on elements in the preview
  const handlePreviewClick = (event) => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    // Get click position relative to iframe
    const rect = iframe.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Find which element was clicked based on position
    const clickedElement = findElementByPosition(x, y);

    if (clickedElement) {
      setSelectedElement(clickedElement.id);
      setShowPropertyPanel(true);

      // Position the property panel near the click
      setPropertyPanelPosition({
        x: Math.min(x + 20, window.innerWidth - 400),
        y: Math.min(y + 20, window.innerHeight - 500)
      });

      // Add visual feedback
      addElementHighlight(clickedElement);
    }
  };

  // Add visual highlight to selected element
  const addElementHighlight = (element) => {
    // Remove existing highlights
    const existingHighlights = document.querySelectorAll('.element-highlight');
    existingHighlights.forEach(highlight => highlight.remove());

    // Add new highlight
    const highlight = document.createElement('div');
    highlight.className = 'element-highlight';
    highlight.style.position = 'absolute';
    highlight.style.pointerEvents = 'none';
    highlight.style.zIndex = '100';

    // Position highlight based on element type
    const iframe = iframeRef.current;
    if (iframe) {
      const previewContainer = previewRef.current;

      if (element.type === 'h1') {
        highlight.style.left = '20px';
        highlight.style.top = '20px';
        highlight.style.width = 'calc(100% - 40px)';
        highlight.style.height = '60px';
      } else if (element.type === 'h3') {
        const sectionIndex = editableElements.filter(el => el.type === 'h3').indexOf(element);
        highlight.style.left = '20px';
        highlight.style.top = `${80 + (sectionIndex * 80)}px`;
        highlight.style.width = 'calc(100% - 40px)';
        highlight.style.height = '40px';
      } else if (element.type === 'p') {
        const textIndex = editableElements.filter(el => el.type === 'p').indexOf(element);
        highlight.style.left = '20px';
        highlight.style.top = `${120 + (textIndex * 60)}px`;
        highlight.style.width = 'calc(100% - 40px)';
        highlight.style.height = '50px';
      }

      if (previewContainer) {
        previewContainer.appendChild(highlight);

        // Remove highlight after 2 seconds
        setTimeout(() => {
          if (highlight.parentNode) {
            highlight.parentNode.removeChild(highlight);
          }
        }, 2000);
      }
    }
  };

  // Find element by click position (simplified approach)
  const findElementByPosition = (x, y) => {
    // Simple position-based detection
    // This is a simplified approach - in a real implementation, you'd need more sophisticated detection

    // Header area (top 20% of iframe)
    if (y < 120) {
      return editableElements.find(el => el.type === 'h1');
    }

    // Section titles (middle areas)
    if (y > 120 && y < 300) {
      const sectionElements = editableElements.filter(el => el.type === 'h3');
      const sectionIndex = Math.floor((y - 120) / 60);
      return sectionElements[sectionIndex] || sectionElements[0];
    }

    // Footer area (bottom 20% of iframe)
    if (y > 400) {
      return editableElements.find(el => el.type === 'p' && el.text.includes('Thank'));
    }

    // Default to first element
    return editableElements[0];
  };

  // Handle hovering over elements in the preview
  const handlePreviewHover = (event) => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const rect = iframe.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const hoveredElement = findElementByPosition(x, y);

    // Visual feedback for hovered element (no state needed)
    if (hoveredElement) {
      // Could add visual highlight here if needed
    }
  };

  const handleElementClick = (elementId) => {
    if (insertionMode) {
      // In insertion mode, select this element as insertion point
      const element = editableElements.find(el => el.id === elementId);
      setSelectedInsertionPoint({ element });
      return;
    }

    setSelectedElement(elementId);
    setShowPropertyPanel(true);
  };

  const handleStartInsertionMode = () => {
    setInsertionMode(true);
    setShowNewSectionPanel(false);
  };

  const handleCancelInsertionMode = () => {
    setInsertionMode(false);
    setSelectedInsertionPoint(null);
  };

  const handleDeleteSection = (elementId) => {
    const element = editableElements.find(el => el.id === elementId);
    if (!element) return;

    // Remove the element from the HTML
    const currentHTML = generateModifiedHTML();
    const updatedHTML = currentHTML.replace(element.fullMatch, '');

    // Update the template with the new HTML
    template.html = updatedHTML;

    // Re-parse elements to remove the deleted section
    const newElements = parseTemplateElements(updatedHTML);
    setEditableElements(newElements);

    // Clear selection if the deleted element was selected
    if (selectedElement === elementId) {
      setSelectedElement(null);
      setShowPropertyPanel(false);
    }

    // Force iframe update
    setTimeout(() => {
      const iframe = iframeRef.current;
      if (iframe) {
        iframe.srcDoc = updatedHTML;
      }
    }, 0);
  };

  const handleDeleteListItem = (elementId) => {
    const element = editableElements.find(el => el.id === elementId);
    if (!element || element.type !== 'li') return;

    // Remove the list item from the HTML
    const currentHTML = generateModifiedHTML();
    const updatedHTML = currentHTML.replace(element.fullMatch, '');

    // Update the template with the new HTML
    template.html = updatedHTML;

    // Re-parse elements to remove the deleted list item
    const newElements = parseTemplateElements(updatedHTML);
    setEditableElements(newElements);

    // Clear selection if the deleted element was selected
    if (selectedElement === elementId) {
      setSelectedElement(null);
      setShowPropertyPanel(false);
    }

    // Force iframe update
    setTimeout(() => {
      const iframe = iframeRef.current;
      if (iframe) {
        iframe.srcDoc = updatedHTML;
      }
    }, 0);
  };

  const handleStyleChange = (property, value) => {
    setElementStyles(prev => ({
      ...prev,
      [selectedElement]: {
        ...prev[selectedElement],
        [property]: value
      }
    }));

    // Force immediate iframe update
    setTimeout(() => {
      const iframe = iframeRef.current;
      if (iframe) {
        const newHTML = generateModifiedHTML();
        iframe.srcDoc = newHTML;
      }
    }, 50);
  };

  const handleTextChange = (value) => {
    setElementTexts(prev => ({
      ...prev,
      [selectedElement]: value
    }));

    // Force immediate iframe update
    setTimeout(() => {
      const iframe = iframeRef.current;
      if (iframe) {
        const newHTML = generateModifiedHTML();
        iframe.srcDoc = newHTML;
      }
    }, 50);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageUrl = e.target.result;
        // Update the image src instead of background styles
        handleTextChange(imageUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddNewSection = (sectionType, insertionPoint = null) => {
    // Count existing sections to create numbered sections
    const existingSections = editableElements.filter(el => el.name.includes('Section')).length;
    const sectionNumber = existingSections + 1;

    let newSectionHTML = '';

    switch (sectionType) {
      case 'heading':
        newSectionHTML = `<h3 style="color: #007185; font-size: 18px; margin: 20px 0 10px 0;">${sectionNumber}. New Section</h3>`;
        break;
      case 'text':
        newSectionHTML = `<p style="margin: 10px 0; line-height: 1.6;">Add your content here...</p>`;
        break;
      case 'image':
        newSectionHTML = `<div style="text-align: center; margin: 20px 0;"><img src="https://via.placeholder.com/300x200/007185/ffffff?text=Your+Image" alt="Your Image" style="max-width: 100%; height: auto; border-radius: 8px;"></div>`;
        break;
      case 'list':
        newSectionHTML = `<ul style="margin: 10px 0; padding-left: 20px;"><li>Feature 1</li><li>Feature 2</li><li>Feature 3</li></ul>`;
        break;
      default:
        return;
    }

    // Add the new section to the template HTML
    const currentHTML = generateModifiedHTML();
    let updatedHTML;

    if (insertionPoint && insertionPoint.element) {
      // Insert after the selected element, but check if it's in the footer
      const elementHTML = insertionPoint.element.fullMatch;
      const elementPosition = currentHTML.indexOf(elementHTML);
      
      // Check if this element is inside a footer
      const beforeElement = currentHTML.substring(0, elementPosition);
      const footerStart = beforeElement.lastIndexOf('<footer') !== -1 || beforeElement.lastIndexOf('<div class="footer') !== -1;
      
      if (footerStart) {
        // Element is inside footer, insert before the footer instead
        const footerMatch = currentHTML.match(/(<(?:footer|div[^>]*class="[^"]*footer[^"]*")[^>]*>.*?<\/(?:footer|div)>)/is);
        if (footerMatch) {
          updatedHTML = currentHTML.replace(footerMatch[1], `  ${newSectionHTML}\n  ${footerMatch[1]}`);
        } else {
          updatedHTML = currentHTML.replace(elementHTML, elementHTML + '\n  ' + newSectionHTML);
        }
      } else {
        // Element is not in footer, insert after it normally
        updatedHTML = currentHTML.replace(elementHTML, elementHTML + '\n  ' + newSectionHTML);
      }
    } else {
      // Find the footer and insert before it, or add at the end if no footer exists
      const footerMatch = currentHTML.match(/(<(?:footer|div[^>]*class="[^"]*footer[^"]*")[^>]*>.*?<\/(?:footer|div)>)/is);
      console.log('Footer detection:', footerMatch);
      if (footerMatch) {
        console.log('Found footer, inserting before it');
        // Insert before the footer
        updatedHTML = currentHTML.replace(footerMatch[1], `  ${newSectionHTML}\n  ${footerMatch[1]}`);
      } else {
        console.log('No footer found, adding at end');
        // No footer found, add at the end
        updatedHTML = currentHTML.replace('</body>', `  ${newSectionHTML}\n</body>`);
      }
    }

    // Update the template with the new HTML
    template.html = updatedHTML;

    // Re-parse elements to include the new section
    const newElements = parseTemplateElements(updatedHTML);
    setEditableElements(newElements);

    // Force iframe update
    setTimeout(() => {
      const iframe = iframeRef.current;
      if (iframe) {
        iframe.srcDoc = updatedHTML;
      }
    }, 0);

    setShowNewSectionPanel(false);
    setInsertionMode(false);
    setSelectedInsertionPoint(null);
  };

  // Convert camelCase to kebab-case for CSS properties
  const toKebabCase = (str) => {
    return str.replace(/([A-Z])/g, '-$1').toLowerCase();
  };

  const generateModifiedHTML = useCallback(() => {
    let modifiedHTML = template.html;

    // Apply text changes first
    Object.entries(elementTexts).forEach(([elementId, text]) => {
      const element = editableElements.find(el => el.id === elementId);
      if (element) {
        if (element.type === 'img') {
          // For images, update the src attribute
          const newElement = element.fullMatch.replace(/src="[^"]*"/, `src="${text}"`);
          modifiedHTML = modifiedHTML.replace(element.fullMatch, newElement);
        } else {
          // For other elements, replace the text content
          const newText = text.replace(/\n/g, '<br/>');
          const newElement = element.fullMatch.replace(element.originalText, newText);
          modifiedHTML = modifiedHTML.replace(element.fullMatch, newElement);
        }
      }
    });

    // Apply style changes - convert to proper CSS
    Object.entries(elementStyles).forEach(([elementId, styles]) => {
      const element = editableElements.find(el => el.id === elementId);
      if (element && styles) {
        // Build inline styles with proper CSS property names
        let inlineStyles = '';
        Object.entries(styles).forEach(([property, value]) => {
          if (value && value !== 'none' && value !== '') {
            // Convert camelCase to kebab-case for CSS properties
            const cssProperty = toKebabCase(property);
            inlineStyles += `${cssProperty}: ${value}; `;
          }
        });

        if (inlineStyles) {
          // Simple approach: find the element by its current text content
          const elementContent = elementTexts[elementId] || element.text;

          // Create a regex to find the element
          const escapedContent = elementContent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(`(<${element.type}[^>]*>)([^<]*${escapedContent}[^<]*)(</${element.type}>)`, 'gi');

          modifiedHTML = modifiedHTML.replace(regex, (match, openTag, content, closeTag) => {
            // Add or update style attribute
            if (openTag.includes('style=')) {
              return openTag.replace(/style="[^"]*"/, `style="${inlineStyles}"`) + content + closeTag;
            } else {
              return openTag.replace('>', ` style="${inlineStyles}">`) + content + closeTag;
            }
          });
        }
      }
    });

    return modifiedHTML;
  }, [template.html, elementTexts, elementStyles, editableElements]);

  // Update iframe when styles or text change
  // Detect mobile devices
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe) {
      const newHTML = generateModifiedHTML();
      iframe.srcDoc = newHTML;
    }
  }, [elementStyles, elementTexts, generateModifiedHTML]);

  const handleExport = () => {
    const finalHTML = generateModifiedHTML();
    navigator.clipboard.writeText(finalHTML);
    alert('Template HTML copied to clipboard!');
  };

  const handleDownload = () => {
    const finalHTML = generateModifiedHTML();
    const blob = new Blob([finalHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${template.name.toLowerCase().replace(/\s+/g, '-')}-template.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const selectedElementData = selectedElement ? editableElements.find(el => el.id === selectedElement) : null;

  return (
    <div className="visual-editor canva-style">
      <div className="editor-header">
        <button onClick={onBack} className="btn btn-back">← Back to Templates</button>
        <h2>Visual Editor - {template.name}</h2>
        <div className="editor-actions">
          <button 
            onClick={() => setShowCode(!showCode)}
            className="btn btn-secondary"
          >
            {showCode ? 'Hide Code' : 'Show Code'}
          </button>
          <button onClick={handleExport} className="btn btn-secondary">
            Copy HTML
          </button>
          <button onClick={handleDownload} className="btn">
            Download
          </button>
        </div>
      </div>

      <div className="editor-container canva-layout">
        {/* Left Sidebar - Element List */}
        <div className="editor-sidebar">
          <div className="sidebar-section">
            <h3>Elements</h3>
            <div className="element-list">
              {editableElements.length > 0 ? (
                editableElements.map(element => (
                  <div
                    key={element.id}
                    className={`element-item ${selectedElement === element.id ? 'selected' : ''} ${insertionMode ? 'insertion-mode' : ''}`}
                    onClick={() => handleElementClick(element.id)}
                  >
                    <div className="element-icon">
                      {element.type === 'h1' ? '📝' :
                        element.type === 'h3' ? '📋' :
                          element.type === 'p' ? '📄' :
                            element.type === 'ul' ? '📋' :
                              element.type === 'li' ? '•' : 
                                element.type === 'img' ? '🖼️' : '🎨'}
                    </div>
                    <div className="element-info">
                      <div className="element-name">{element.name}</div>
                      <div className="element-text">{element.text.substring(0, 30)}...</div>
                    </div>
                    <button
                      className="delete-element-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        const deleteFunction = element.type === 'li' ? handleDeleteListItem : handleDeleteSection;
                        if (window.confirm(`Are you sure you want to delete "${element.name}"?`)) {
                          deleteFunction(element.id);
                        }
                      }}
                      title="Delete this element"
                    >
                      ×
                    </button>
                  </div>
                ))
              ) : (
                <div className="no-elements">
                  <p>No editable elements found.</p>
                  <p>Try refreshing the page or check the console for debugging info.</p>
                </div>
              )}
            </div>

            {/* Add New Section Button */}
            <div className="add-section-container">
              {!insertionMode ? (
                <button
                  className="add-section-btn"
                  onClick={() => setShowNewSectionPanel(!showNewSectionPanel)}
                >
                  <span className="add-icon">+</span>
                  <span>Add New Section</span>
                </button>
              ) : (
                <div className="insertion-mode-panel">
                  <div className="insertion-instructions">
                    <h4>Click on an element to insert after it</h4>
                    <button
                      className="cancel-btn"
                      onClick={handleCancelInsertionMode}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {showNewSectionPanel && !insertionMode && (
                <div className="new-section-panel">
                  <h4>Choose Section Type:</h4>
                  <div className="section-types">
                    <button
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('heading')}
                    >
                      <span className="section-icon">📝</span>
                      <span>Heading</span>
                    </button>
                    <button
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('text')}
                    >
                      <span className="section-icon">📄</span>
                      <span>Text Block</span>
                    </button>
                    <button
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('image')}
                    >
                      <span className="section-icon">🖼️</span>
                      <span>Image</span>
                    </button>
                    <button
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('list')}
                    >
                      <span className="section-icon">📋</span>
                      <span>List</span>
                    </button>
                  </div>

                  <div className="placement-options">
                    <button
                      className="placement-btn"
                      onClick={() => handleAddNewSection('heading')}
                    >
                      Add at End
                    </button>
                    <button
                      className="placement-btn primary"
                      onClick={handleStartInsertionMode}
                    >
                      Choose Position
                    </button>
                  </div>
                </div>
              )}

              {insertionMode && selectedInsertionPoint && (
                <div className="insertion-confirmation">
                  <h4>Insert after: {selectedInsertionPoint.element.name}</h4>
                  <div className="section-types">
                    <button
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('heading', selectedInsertionPoint)}
                    >
                      <span className="section-icon">📝</span>
                      <span>Heading</span>
                    </button>
            <button 
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('text', selectedInsertionPoint)}
            >
                      <span className="section-icon">📄</span>
                      <span>Text Block</span>
            </button>
            <button 
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('image', selectedInsertionPoint)}
            >
                      <span className="section-icon">🖼️</span>
                      <span>Image</span>
            </button>
            <button 
                      className="section-type-btn"
                      onClick={() => handleAddNewSection('list', selectedInsertionPoint)}
            >
                      <span className="section-icon">📋</span>
                      <span>List</span>
            </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Canvas Area */}
        <div className="editor-canvas canva-canvas">
          <div className="canvas-header">
            <h3>
              {insertionMode
                ? "Click on any element to insert after it"
                : "Click on any element to edit it"
              }
            </h3>
            {!insertionMode && <p>Hover over elements to see them highlighted</p>}
            {insertionMode && (
              <div className="insertion-mode-indicator">
                <span className="insertion-icon">📍</span>
                <span>Insertion Mode Active - Click an element to place new section after it</span>
              </div>
            )}
          </div>

            <div
              className="preview-container canva-preview"
              ref={previewRef}
              onClick={handlePreviewClick}
            onMouseMove={handlePreviewHover}
          >
            <iframe
              ref={iframeRef}
              srcDoc={generateModifiedHTML()}
              title="Template Preview"
              className="preview-iframe canva-iframe"
              sandbox="allow-same-origin"
            />
          </div>

          {/* Floating Property Panel */}
          {showPropertyPanel && selectedElementData && (
            <div
              className="floating-property-panel"
              style={{
                left: propertyPanelPosition.x,
                top: propertyPanelPosition.y
              }}
            >
              <div className="panel-header">
                <h4>Edit {selectedElementData.name}</h4>
                <button
                  className="close-panel"
                  onClick={() => setShowPropertyPanel(false)}
                >
                  ×
                </button>
              </div>

              <div className="panel-content">
                {/* Text Content */}
                <div className="property-group">
                  <label>Text Content:</label>
                  <textarea
                    value={elementTexts[selectedElement] || selectedElementData.text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    rows="3"
                    className="property-input"
                    placeholder="Enter your text..."
                  />
                </div>

                {/* Image-specific controls */}
                {selectedElementData.type === 'img' && (
                  <div className="property-group">
                    <label>Image URL:</label>
                    <input
                      type="url"
                      value={(() => {
                        // First check if we have custom text (URL changes)
                        const customText = elementTexts[selectedElement];
                        if (customText) {
                          return customText;
                        }
                        // Otherwise extract from original HTML - prioritize src over alt
                        const srcMatch = selectedElementData.fullMatch.match(/src="([^"]*)"/);
                        return srcMatch ? srcMatch[1] : '';
                      })()}
                      onChange={(e) => handleTextChange(e.target.value)}
                      className="property-input"
                      placeholder="Enter image URL..."
                    />
                    
                    <label>Upload Image:</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="property-input"
                    />
                    
                    <div className="image-size-controls">
                      <label>Width:</label>
                      <input
                        type="number"
                        value={(() => {
                          // First check if we have custom styles
                          const customWidth = elementStyles[selectedElement]?.width || '';
                          if (customWidth) {
                            return customWidth.replace('px', '');
                          }
                          // Otherwise extract from original HTML
                          const widthMatch = selectedElementData.fullMatch.match(/width[:\s]*(\d+)px/i);
                          return widthMatch ? widthMatch[1] : '300';
                        })()}
                        onChange={(e) => handleStyleChange('width', e.target.value + 'px')}
                        className="property-input"
                        placeholder="300"
                      />
                      
                      <label>Height:</label>
                      <input
                        type="number"
                        value={(() => {
                          // First check if we have custom styles
                          const customHeight = elementStyles[selectedElement]?.height || '';
                          if (customHeight) {
                            return customHeight.replace('px', '');
                          }
                          // Otherwise extract from original HTML
                          const heightMatch = selectedElementData.fullMatch.match(/height[:\s]*(\d+)px/i);
                          return heightMatch ? heightMatch[1] : '200';
                        })()}
                        onChange={(e) => handleStyleChange('height', e.target.value + 'px')}
                        className="property-input"
                        placeholder="200"
                      />
                    </div>
                  </div>
                )}

                {/* Color Section */}
                <div className="property-section">
                  <h5>Colors</h5>

                  <div className="color-grid">
                    <div className="color-option">
                      <label>Text Color</label>
                      <div className="color-input-group">
                        <input
                          type="color"
                          value={elementStyles[selectedElement]?.color || '#000000'}
                          onChange={(e) => handleStyleChange('color', e.target.value)}
                          className="color-picker"
                        />
                <input
                  type="text"
                          value={elementStyles[selectedElement]?.color || '#000000'}
                          onChange={(e) => handleStyleChange('color', e.target.value)}
                          className="color-text"
                          placeholder="#000000"
                        />
                      </div>
              </div>

                    <div className="color-option">
                      <label>Background</label>
                      <div className="color-input-group">
                <input
                  type="color"
                          value={elementStyles[selectedElement]?.backgroundColor || '#ffffff'}
                          onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                          className="color-picker"
                        />
                        <input
                          type="text"
                          value={elementStyles[selectedElement]?.backgroundColor || '#ffffff'}
                          onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
                          className="color-text"
                          placeholder="#ffffff"
                />
              </div>
                    </div>
                  </div>

                  {/* Quick Color Presets */}
                  <div className="color-presets">
                    <label>Quick Colors:</label>
                    <div className="preset-colors">
                      {['#000000', '#ffffff', '#007185', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'].map(color => (
                        <button
                          key={color}
                          className="preset-color"
                          style={{ backgroundColor: color }}
                          onClick={() => handleStyleChange('color', color)}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Typography Section */}
                <div className="property-section">
                  <h5>Typography</h5>

                  <div className="typography-grid">
                    <div className="typography-option">
                      <label>Font Size</label>
                      <div className="size-controls">
                        <button
                          className="size-btn"
                          onClick={() => {
                            const currentSize = parseInt(elementStyles[selectedElement]?.fontSize || '16');
                            handleStyleChange('fontSize', `${Math.max(8, currentSize - 2)}px`);
                          }}
                        >
                          -
                        </button>
                <input
                          type="number"
                          value={parseInt(elementStyles[selectedElement]?.fontSize || '16')}
                          onChange={(e) => handleStyleChange('fontSize', `${e.target.value}px`)}
                          className="size-input"
                          min="8"
                          max="72"
                        />
                        <button
                          className="size-btn"
                          onClick={() => {
                            const currentSize = parseInt(elementStyles[selectedElement]?.fontSize || '16');
                            handleStyleChange('fontSize', `${Math.min(72, currentSize + 2)}px`);
                          }}
                        >
                          +
                        </button>
                      </div>
              </div>

                    <div className="typography-option">
                      <label>Font Weight</label>
                      <div className="weight-buttons">
                        <button
                          className={`weight-btn ${elementStyles[selectedElement]?.fontWeight === 'lighter' ? 'active' : ''}`}
                          onClick={() => handleStyleChange('fontWeight', 'lighter')}
                        >
                          Light
                        </button>
                        <button
                          className={`weight-btn ${elementStyles[selectedElement]?.fontWeight === 'normal' ? 'active' : ''}`}
                          onClick={() => handleStyleChange('fontWeight', 'normal')}
                        >
                          Regular
                        </button>
              <button 
                          className={`weight-btn ${elementStyles[selectedElement]?.fontWeight === 'bold' ? 'active' : ''}`}
                          onClick={() => handleStyleChange('fontWeight', 'bold')}
              >
                          Bold
              </button>
            </div>
                    </div>
                  </div>
        </div>

                {/* Alignment Section */}
                <div className="property-section">
                  <h5>Alignment</h5>

                  <div className="alignment-buttons">
                    <button
                      className={`align-btn ${elementStyles[selectedElement]?.textAlign === 'left' ? 'active' : ''}`}
                      onClick={() => handleStyleChange('textAlign', 'left')}
                      title="Align Left"
                    >
                      ⬅️
                    </button>
                    <button
                      className={`align-btn ${elementStyles[selectedElement]?.textAlign === 'center' ? 'active' : ''}`}
                      onClick={() => handleStyleChange('textAlign', 'center')}
                      title="Align Center"
                    >
                      ↔️
                    </button>
                    <button
                      className={`align-btn ${elementStyles[selectedElement]?.textAlign === 'right' ? 'active' : ''}`}
                      onClick={() => handleStyleChange('textAlign', 'right')}
                      title="Align Right"
                    >
                      ➡️
                    </button>
                  </div>
          </div>
          
                {/* Layout Section */}
                <div className="property-section">
                  <h5>Layout</h5>

                  <div className="layout-buttons">
            <button 
                      className={`layout-btn ${elementStyles[selectedElement]?.margin === '0 auto' ? 'active' : ''}`}
                      onClick={() => handleStyleChange('margin', '0 auto')}
                      title="Center Element"
            >
                      Center
            </button>
            <button 
                      className={`layout-btn ${elementStyles[selectedElement]?.margin === '0' ? 'active' : ''}`}
                      onClick={() => handleStyleChange('margin', '0')}
                      title="Reset Margin"
            >
                      Reset
            </button>
                  </div>
                </div>

                {/* Image Section */}
                <div className="property-section">
                  <h5>Image</h5>

                  <div className="image-options">
                    <div className="image-upload">
                      <label>Upload Image:</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e)}
                        className="image-input"
                      />
                    </div>

                    <div className="image-url">
                      <label>Image URL:</label>
                      <input
                        type="url"
                        value={elementStyles[selectedElement]?.backgroundImage ?
                          elementStyles[selectedElement].backgroundImage.replace('url(', '').replace(')', '') : ''}
                        onChange={(e) => handleStyleChange('backgroundImage', `url(${e.target.value})`)}
                        className="property-input"
                        placeholder="https://example.com/image.jpg"
                      />
          </div>

                    <div className="image-size">
                      <label>Image Size:</label>
                      <div className="size-controls">
                        <button
                          className="size-btn"
                          onClick={() => {
                            const currentSize = parseInt(elementStyles[selectedElement]?.width || '100');
                            handleStyleChange('width', `${Math.max(50, currentSize - 10)}%`);
                          }}
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={parseInt(elementStyles[selectedElement]?.width || '100')}
                          onChange={(e) => handleStyleChange('width', `${e.target.value}%`)}
                          className="size-input"
                          min="10"
                          max="100"
                        />
                        <button
                          className="size-btn"
                          onClick={() => {
                            const currentSize = parseInt(elementStyles[selectedElement]?.width || '100');
                            handleStyleChange('width', `${Math.min(100, currentSize + 10)}%`);
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Effects Section */}
                <div className="property-section">
                  <h5>Effects</h5>

                  <div className="effect-options">
                    <div className="effect-option">
                      <label>
                        <input
                          type="checkbox"
                          checked={elementStyles[selectedElement]?.textTransform === 'uppercase'}
                          onChange={(e) => handleStyleChange('textTransform', e.target.checked ? 'uppercase' : 'none')}
                        />
                        Uppercase
                      </label>
            </div>

                    <div className="effect-option">
                      <label>
                        <input
                          type="checkbox"
                          checked={elementStyles[selectedElement]?.fontStyle === 'italic'}
                          onChange={(e) => handleStyleChange('fontStyle', e.target.checked ? 'italic' : 'normal')}
                        />
                        Italic
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {showCode && (
            <div className={`code-preview ${isMobile ? 'mobile-visible' : ''}`}>
              <h3>Generated HTML Code</h3>
              {isMobile && (
                <button 
                  className="close-code-btn"
                  onClick={() => setShowCode(false)}
                >
                  Close
                </button>
              )}
              <textarea
                value={generateModifiedHTML()}
                readOnly
                rows={isMobile ? "20" : "15"}
                className="code-textarea"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisualEditor;
