import { useState, useRef, useEffect } from 'react';

const CustomDropdown = ({ surahNames, formData, handleChange, fieldName }) => {
    const [searchTerm, setSearchTerm] = useState(formData || '');
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        setSearchTerm(formData || '');
    }, [formData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearchChange = (event) => {
        setSearchTerm(event.target.value);
        setIsOpen(true);
    };

    const handleOptionClick = (option) => {
        setSearchTerm(option.name);
        handleChange({ target: { name: fieldName, value: option.name } });
        setIsOpen(false);
    };

    const safeSearchTerm = String(searchTerm).toLowerCase();

    const filteredOptions = surahNames.filter(option =>
        typeof option.name === 'string' && option.name.toLowerCase().includes(safeSearchTerm)
    );

    return (
        <div ref={dropdownRef} style={{ position: 'relative', width: '100%' }}>
            <div style={{ position: 'relative' }}>
                <input
                    type="text"
                    placeholder="Select Surah"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    onClick={() => setIsOpen(!isOpen)}
                    style={{
                        width: '100%',
                        padding: '12px 40px 12px 16px',
                        border: '2px solid #e2e8f0',
                        borderRadius: '10px',
                        fontSize: '0.95rem',
                        color: '#1e293b',
                        background: '#f8fafc',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box',
                        outline: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.25s ease',
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = '#0f3d66';
                        e.target.style.background = 'white';
                        e.target.style.boxShadow = '0 0 0 4px rgba(15, 61, 102, 0.1)';
                    }}
                    onBlur={(e) => {
                        if (!isOpen) {
                            e.target.style.borderColor = '#e2e8f0';
                            e.target.style.background = '#f8fafc';
                            e.target.style.boxShadow = 'none';
                        }
                    }}
                />
                <div style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    pointerEvents: 'none',
                }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f3d66" strokeWidth="2.5">
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </div>
            </div>

            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: '0',
                    right: '0',
                    backgroundColor: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    maxHeight: '250px',
                    overflowY: 'auto',
                    zIndex: '100',
                    boxShadow: '0 8px 25px rgba(15, 61, 102, 0.15)',
                    marginTop: '4px',
                }}>
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((option, index) => (
                            <div
                                key={index}
                                style={{
                                    padding: '12px 16px',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    color: '#1e293b',
                                    borderBottom: index < filteredOptions.length - 1 ? '1px solid #f1f5f9' : 'none',
                                    transition: 'background 0.15s ease',
                                }}
                                onClick={() => handleOptionClick(option)}
                                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8fafc'}
                                onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                            >
                                {option.name}
                            </div>
                        ))
                    ) : (
                        <div style={{
                            padding: '16px',
                            textAlign: 'center',
                            color: '#94a3b8',
                            fontSize: '0.9rem',
                        }}>
                            No surah found
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CustomDropdown;