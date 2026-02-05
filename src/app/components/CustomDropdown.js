import { useState } from 'react';

const CustomDropdown = ({ surahNames, formData, handleChange, fieldName }) => {
    const [searchTerm, setSearchTerm] = useState(formData || ''); // Initialize with the value from formData
    const [isOpen, setIsOpen] = useState(false);

    const handleSearchChange = (event) => {
        setSearchTerm(event.target.value);
    };

    const handleOptionClick = (option) => {
        setSearchTerm(option.name); // Set the Surah name in the search input
        handleChange({ target: { name: fieldName, value: option.name } }); // Update formData with the whole Surah object
        setIsOpen(false); // Close the dropdown
    };

    // Ensure searchTerm is a string before calling toLowerCase
    const safeSearchTerm = String(searchTerm).toLowerCase(); // Convert searchTerm to a string

    const filteredOptions = surahNames.filter(option =>
        typeof option.name === 'string' && option.name.toLowerCase().includes(safeSearchTerm)
    );

    const dropdownStyles = {
        position: 'relative',
        width: '100%',
        maxWidth: '450px',
        // margin: '10px 0',
    };

    const labelStyles = {
        display: 'block',
        fontSize: '14px',
        color: '#007bff', // Blue color for the label
        marginBottom: '5px',
    };

    const inputWrapperStyles = {
        position: 'relative',
        width: '100%',
    };

    const inputStyles = {
        width: '100%',
        // padding: '10px',
        paddingRight: '30px', // Space for the dropdown icon
        border: '1px solid #ccc',
        borderRadius: '4px', // Rounded corners
        boxSizing: 'border-box',
        fontSize: '14px',
    };

    const dropdownIconStyles = {
        position: 'absolute',
        right: '10px',
        top: '50%',
        transform: 'translateY(-50%)',
        fontSize: '14px',
        color: '#050505',
        cursor: 'pointer',
    };

    const dropdownItemsStyles = {
        position: 'absolute',
        top: '100%',
        left: '0',
        right: '0',
        backgroundColor: 'white',
        border: '1px solid #ccc',
        maxHeight: '300px',
        overflowY: 'auto',
        zIndex: '10',
        borderRadius: '4px',
        boxShadow: '0 2px 5px rgba(0, 0, 0, 0.2)',
    };

    const dropdownItemStyles = {
        padding: '10px',
        cursor: 'pointer',
        fontSize: '14px',
    };

    const dropdownItemHoverStyles = {
        backgroundColor: '#f1f1f1',
    };

    return (
        <div style={dropdownStyles}>
            <div style={inputWrapperStyles}>
                <input
                    type="text"
                    placeholder="Select Surah"
                    value={searchTerm}
                    onClick={() => setIsOpen(!isOpen)}
                    onChange={handleSearchChange}
                    style={inputStyles}
                />

            </div>

            {isOpen && (
                <div style={dropdownItemsStyles}>
                    {filteredOptions.map((option, index) => (
                        <div
                            key={index}
                            style={dropdownItemStyles}
                            onClick={() => handleOptionClick(option)}
                            onMouseEnter={(e) => e.target.style.backgroundColor = dropdownItemHoverStyles.backgroundColor}
                            onMouseLeave={(e) => e.target.style.backgroundColor = ''}
                        >
                            {option.name} {/* Show Surah name */}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CustomDropdown;
