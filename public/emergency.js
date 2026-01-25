// Emergency Button Functions - Reusable across all pages

function openEmergencyModal() {
    document.getElementById('emergencyModal').classList.add('active');
}

function closeEmergencyModal() {
    document.getElementById('emergencyModal').classList.remove('active');
}

function callEmergency() {
    if (confirm('Are you sure you want to call emergency services? This will dial 100 (India) or 911 (US).')) {
        window.location.href = 'tel:100';
    }
}

function shareLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const url = `https://www.google.com/maps?q=${lat},${lng}`;
            const message = `Emergency! My location: ${url}`;
            
            if (navigator.share) {
                navigator.share({
                    title: 'Emergency Location',
                    text: message,
                    url: url
                }).catch(err => {
                    copyToClipboard(url);
                    alert('Location copied to clipboard! Share it with your emergency contact.');
                });
            } else {
                copyToClipboard(url);
                alert('Location copied to clipboard! Share it with your emergency contact.\n\n' + url);
            }
        }, function(error) {
            alert('Unable to get your location. Please enable location services.');
        });
    } else {
        alert('Geolocation is not supported by your browser.');
    }
}

function contactTrustedContact() {
    const trustedContact = localStorage.getItem('trustedContact');
    if (trustedContact) {
        const contact = JSON.parse(trustedContact);
        if (confirm(`Call your trusted contact: ${contact.name}?`)) {
            window.location.href = `tel:${contact.phone}`;
        }
    } else {
        const name = prompt('Enter trusted contact name:');
        const phone = prompt('Enter trusted contact phone number:');
        if (name && phone) {
            localStorage.setItem('trustedContact', JSON.stringify({ name, phone }));
            if (confirm(`Call ${name}?`)) {
                window.location.href = `tel:${phone}`;
            }
        }
    }
}

function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
    } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
    }
}

// Emergency Button HTML Component
const emergencyButtonHTML = `
    <!-- Emergency Button -->
    <div class="emergency-btn" onclick="openEmergencyModal()" title="Emergency Help">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
        </svg>
    </div>

    <!-- Emergency Modal -->
    <div id="emergencyModal" class="emergency-modal">
        <div class="emergency-modal-content">
            <button class="emergency-close-btn" onclick="closeEmergencyModal()">
                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
            </button>
            <div class="emergency-modal-header">
                <h2>
                    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style="width: 32px; height: 32px; fill: #FF3B30;">
                        <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
                    </svg>
                    Emergency Help
                </h2>
                <p>Choose an option to get immediate assistance</p>
            </div>
            <div class="emergency-options">
                <button class="emergency-option-btn primary-emergency" onclick="callEmergency()">
                    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                    </svg>
                    Call Emergency (100/911)
                </button>
                <button class="emergency-option-btn secondary-emergency" onclick="shareLocation()">
                    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                    Share My Location
                </button>
                <button class="emergency-option-btn secondary-emergency" onclick="contactTrustedContact()">
                    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                    </svg>
                    Contact Trusted Contact
                </button>
            </div>
            <button class="emergency-option-btn secondary-emergency" onclick="closeEmergencyModal()" style="margin-top: 8px;">
                Cancel
            </button>
        </div>
    </div>
`;

// Initialize emergency modal close on outside click
document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById('emergencyModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeEmergencyModal();
            }
        });
    }
});

