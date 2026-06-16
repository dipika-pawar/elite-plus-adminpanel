AOS.init({ duration: 800 });

// --- CONFIGURATION ---
const BASE_URL = 'http://localhost:5000';


// --- PAGE INITIALIZATION & SECURITY ---
const sections = document.querySelectorAll('.content-section');
const menuItems = document.querySelectorAll('#menu-list li[data-target]');

document.addEventListener('DOMContentLoaded', () => {
    const userData = JSON.parse(localStorage.getItem('userData'));
    
    if (userData && userData.role === 'admin') {
        showSection('dashboard-admin');
        loadUserList(); 
       
    } else {
        alert("Unauthorized Access! Please Login as Admin.");
        window.location.href = "../eliteplustraining/index.html"; 
    }
});

function showSection(targetId) {
    sections.forEach(s => {
        s.style.display = (s.id === targetId) ? 'block' : 'none';
    });
    menuItems.forEach(i => {
        i.classList.remove('active');
        if(i.getAttribute('data-target') === targetId) i.classList.add('active');
    });
    AOS.refresh();
}

// --- LOGOUT LOGIC ---
document.querySelector('.logout a').addEventListener('click', function(e) {
    e.preventDefault(); 
    if(confirm("Are you sure you want to logout?")) {
        localStorage.removeItem('userData');
        localStorage.removeItem('token');
        window.location.href = "../eliteplustraining/index.html"; 
    }
});

menuItems.forEach(item => {
    item.addEventListener('click', () => {
        const target = item.getAttribute('data-target');
        showSection(target);
    });
});

// --- USER LIST LOADING ---
const ADMIN_API_URL = 'http://localhost:5000/api/auth/all-users';
async function loadUserList() {
    const userBody = document.getElementById('user-table-body');
    if (!userBody) return;
    try {
        const response = await fetch(ADMIN_API_URL);
        const result = await response.json();
        if (result.success && result.data) {
            userBody.innerHTML = ""; 
            result.data.forEach(user => {
                const regDate = new Date(user.created_at).toLocaleDateString('en-GB');
                userBody.innerHTML += `
                    <tr>
                        <td>#${user.id}</td>
                        <td><strong>${user.username}</strong></td>
                        <td>${user.email}</td>
                        <td>${regDate}</td>
                    </tr>`;
            });
        }
    } catch (error) {
        userBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:red;">🔌 Server Error!</td></tr>`;
    }
}

// --- HELPER FOR IMAGE PREVIEW ---
function setupImagePreview(inputId, previewId, textId) {
    const inputEl = document.getElementById(inputId);
    if(!inputEl) return;
    inputEl.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                document.getElementById(previewId).src = e.target.result;
                document.getElementById(previewId).style.display = "block";
                document.getElementById(textId).style.display = "none";
            };
            reader.readAsDataURL(file);
        }
    });
}
setupImagePreview('imageInput', 'modalPreview', 'file-name');
setupImagePreview('tImageInput', 'tModalPreview', 't-file-name');
setupImagePreview('pImageInput', 'pModalPreview', 'p-file-name');

// --- GALLERY LOGIC (BACKEND INTEGRATED) ---
const G_API = "http://localhost:5000/api/gallery";
let isEditMode = false;
let currentEditId = null;

document.addEventListener('DOMContentLoaded', () => {
    fetchGallery();

    // फॉर्म सबमिट हँडलर
    document.getElementById('galleryForm').addEventListener('submit', handleGallerySubmit);

    // इमेज निवडल्यावर प्रिव्ह्यू दाखवण्यासाठी
    document.getElementById('imageInput').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            document.getElementById('file-name').innerText = file.name;
            const reader = new FileReader();
            reader.onload = (event) => {
                const preview = document.getElementById('modalPreview');
                preview.src = event.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });
});

// --- 1. सर्व गॅलरी आयटम्स दाखवणे (READ) ---
async function fetchGallery() {
    try {
        const res = await fetch(`${G_API}/all`);
        const result = await res.json();
        const tbody = document.getElementById('gallery-body');
        tbody.innerHTML = "";

        if (result.success) {
            result.data.forEach(item => {
                tbody.innerHTML += `
                    <tr>
                        <td><img src="http://localhost:5000${item.image_url}" class="table-img" style="width:60px; height:45px; object-fit:cover; border-radius:4px;"></td>
                        <td>${item.title}</td>
                        <td><span class="badge-label">${item.category_label}</span></td>
                        <td><code>${item.category}</code></td>
                        <td>
                            <button onclick="editGallery(${JSON.stringify(item).replace(/"/g, '&quot;')})" class="btn-edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="deleteGallery(${item.id})" class="btn-delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
        }
    } catch (err) {
        console.error("Error fetching gallery:", err);
    }
}

// --- 2. ॲड किंवा अपडेट हँडल करणे (CREATE / UPDATE) ---
async function handleGallerySubmit(e) {
    e.preventDefault();

    const formData = new FormData();
    formData.append('title', document.getElementById('imgTitle').value);
    formData.append('category_label', document.getElementById('imgCategoryLabel').value);
    formData.append('category', document.getElementById('imgCategory').value);

    const imageFile = document.getElementById('imageInput').files[0];
    if (imageFile) {
        formData.append('image', imageFile);
    } else if (!isEditMode) {
        alert("Please select an image!");
        return;
    }

    const url = isEditMode ? `${G_API}/update/${currentEditId}` : `${G_API}/add`;
    const method = isEditMode ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, { method: method, body: formData });
        const data = await res.json();

        if (data.success) {
            alert(isEditMode ? "Updated successfully!" : "Added successfully!");
            closeModal();
            fetchGallery();
        } else {
            alert("Error: " + data.error);
        }
    } catch (err) {
        console.error("Submission error:", err);
    }
}

// --- 3. एडिट मोड उघडणे ---
function editGallery(item) {
    isEditMode = true;
    currentEditId = item.id;
    
    document.getElementById('gModalTitle').innerText = "Edit Gallery Image";
    document.getElementById('imgTitle').value = item.title;
    document.getElementById('imgCategoryLabel').value = item.category_label;
    document.getElementById('imgCategory').value = item.category;

    const preview = document.getElementById('modalPreview');
    preview.src = `http://localhost:5000${item.image_url}`;
    preview.style.display = 'block';
    document.getElementById('file-name').innerText = "Change image (optional)";

    document.getElementById('galleryModal').classList.add('active');
}

// --- 4. डिलीट करणे ---
async function deleteGallery(id) {
    if (confirm("Are you sure you want to delete this image?")) {
        try {
            const res = await fetch(`${G_API}/delete/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                fetchGallery();
            }
        } catch (err) {
            console.error("Delete error:", err);
        }
    }
}

// --- UI Helpers (Modal) ---
function openModal() {
    isEditMode = false;
    currentEditId = null;
    document.getElementById('galleryForm').reset();
    document.getElementById('gModalTitle').innerText = "Add New Image";
    document.getElementById('modalPreview').style.display = 'none';
    document.getElementById('file-name').innerText = "Click to upload image";
    document.getElementById('galleryModal').classList.add('active');
}

function closeModal() {
    document.getElementById('galleryModal').classList.remove('active');
}

// --- TRAINING & PRODUCT LOGIC (Static Content as per your original code) ---

const T_API = "http://localhost:5000/api/trainings";
let isTEdit = false;
let currentTId = null;

// Page लोड झाल्यावर डेटा फेच करणे
document.addEventListener('DOMContentLoaded', () => {
    fetchTrainings();
});

// 1. सर्व Trainings फेच करून टेबलमध्ये दाखवणे
async function fetchTrainings() {
    try {
        const res = await fetch(`${T_API}/all`);
        const result = await res.json();
        const tbody = document.getElementById('training-body');
        tbody.innerHTML = "";

        if (result.success) {
            result.data.forEach(t => {
                tbody.innerHTML += `
                    <tr>
                        <td>
                            <img src="http://localhost:5000${t.image_url}" class="table-img" 
                                 style="width:50px; height:50px; object-fit:cover; border-radius:4px;">
                        </td>
                        <td><b>${t.title}</b></td>
                        <td>${t.duration}</td>
                        <td>${t.instructor || 'Elite Plus Expert'}</td>
                        <td>
                            <button class="btn-edit" onclick='editTraining(${JSON.stringify(t)})'>
                                <i class="fas fa-edit"></i>
                            </td>
                            <button class="btn-delete" onclick="deleteTraining(${t.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
        }
    } catch (err) {
        console.error("Error fetching trainings:", err);
    }
}

// 2. Modal उघडणे (Add New साठी)
function openTrainingModal() {
    isTEdit = false;
    currentTId = null;
    document.getElementById('trainingForm').reset();
    document.getElementById('tModalTitle').innerText = "Add New Training";
    document.getElementById('tModalPreview').style.display = 'none';
    document.getElementById('t-file-name').innerText = "Upload Thumbnail";
    document.getElementById('trainingModal').style.display = 'flex';
}

// 3. Modal बंद करणे
function closeTrainingModal() {
    document.getElementById('trainingModal').style.display = 'none';
}

// 4. Image Preview दाखवणे
function previewTImage(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('tModalPreview');
            preview.src = e.target.result;
            preview.style.display = 'block';
            document.getElementById('t-file-name').innerText = input.files[0].name;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

// 5. Save किंवा Update करणे (Submit Logic)
document.getElementById('trainingForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('title', document.getElementById('tName').value);
    formData.append('subtitle', document.getElementById('tSubtitle').value);
    formData.append('badge', document.getElementById('tBadge').value);
    formData.append('instructor', document.getElementById('tInstructor').value);
    formData.append('duration', document.getElementById('tDuration').value);
    formData.append('description', document.getElementById('tDesc').value);
    formData.append('certificate_details', document.getElementById('tCert').value);
    formData.append('features', document.getElementById('tFeatures').value);
    formData.append('keywords', document.getElementById('tKeywords').value);

    const imgInput = document.getElementById('tImageInput');
    if (imgInput.files[0]) {
        formData.append('image', imgInput.files[0]);
    }

    const url = isTEdit ? `${T_API}/update/${currentTId}` : `${T_API}/add`;
    const method = isTEdit ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, { method, body: formData });
        const result = await res.json();

        if (result.success) {
            alert(isTEdit ? "Training updated successfully!" : "Training added successfully!");
            closeTrainingModal();
            fetchTrainings();
        } else {
            alert("Error: " + result.error);
        }
    } catch (err) {
        console.error("Submission error:", err);
    }
});

// 6. Edit साठी फॉर्ममध्ये डेटा भरणे
window.editTraining = function(t) {
    isTEdit = true;
    currentTId = t.id;
    
    document.getElementById('tModalTitle').innerText = "Edit Training";
    document.getElementById('tName').value = t.title;
    document.getElementById('tSubtitle').value = t.subtitle || "";
    document.getElementById('tBadge').value = t.badge || "";
    document.getElementById('tInstructor').value = t.instructor || "";
    document.getElementById('tDuration').value = t.duration || "";
    document.getElementById('tDesc').value = t.description || "";
    document.getElementById('tCert').value = t.certificate_details || "";
    document.getElementById('tFeatures').value = t.features || "";
    document.getElementById('tKeywords').value = t.keywords || "";

    const preview = document.getElementById('tModalPreview');
    if (t.image_url) {
        preview.src = `http://localhost:5000${t.image_url}`;
        preview.style.display = 'block';
        document.getElementById('t-file-name').innerText = "Current Image";
    }

    document.getElementById('trainingModal').style.display = 'flex';
};

// 7. Training Delete करणे
window.deleteTraining = async function(id) {
    if (confirm("Are you sure you want to delete this training?")) {
        try {
            const res = await fetch(`${T_API}/delete/${id}`, { method: 'DELETE' });
            const result = await res.json();
            if (result.success) {
                fetchTrainings();
            }
        } catch (err) {
            console.error("Delete error:", err);
        }
    }
};



// --- PRODUCT LOGIC ---
const API_URL = "http://localhost:5000/api/products";
let editProdId = null;

// ऑटोमॅटिक स्लग जनरेट करण्यासाठी फंक्शन
function generateSlug(text) {
    const slug = text
        .toLowerCase()
        .trim()
        .replace(/[^\w ]+/g, '') // स्पेशल कॅरेक्टर्स काढून टाकणे
        .replace(/ +/g, '-');    // स्पेस ऐवजी '-' टाकणे
    document.getElementById('pSlug').value = slug;
}

// इमेज सिलेक्ट केल्यावर त्याचा प्रिव्ह्यू दाखवण्यासाठी आणि लेबल बदलण्यासाठी
document.getElementById('pImageInput').addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        document.getElementById('p-file-name').innerText = file.name;
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('pModalPreview');
            preview.src = e.target.result;
            preview.style.display = "block";
        }
        reader.readAsDataURL(file);
    }
});

// --- 1. FETCH ALL (READ) ---
async function fetchProducts() {
    try {
        const response = await fetch(`${API_URL}/all`);
        const result = await response.json();
        const tbody = document.getElementById('product-body');
        
        if (!tbody) return;
        tbody.innerHTML = "";

        if (result.success) {
            result.data.forEach(prod => {
                const shortDesc = prod.description && prod.description.length > 40 
                    ? prod.description.substring(0, 40) + "..." 
                    : (prod.description || '');

                const prodData = encodeURIComponent(JSON.stringify(prod));

                tbody.innerHTML += `
                    <tr>
                        <td><div class="img-preview"><img src="http://localhost:5000${prod.image_url}" width="50" style="border-radius:4px; height:50px; object-fit:cover;"></div></td>
                        <td><strong>${prod.product_name}</strong></td>
                        <td><code>/product/${prod.slug}</code></td>
                        <td><span class="badge">${prod.category_display}</span></td>
                        <td>${shortDesc}</td>
                        <td>
                            <button class="action-btn edit" onclick="prepareEdit('${prodData}')" style="background:#ffc107; border:none; padding:5px 10px; border-radius:4px; color:white; cursor:pointer; margin-right:5px;">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn delete" onclick="deleteProduct(${prod.id})" style="background:#dc3545; border:none; padding:5px 10px; border-radius:4px; color:white; cursor:pointer;">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>`;
            });
        }
    } catch (err) {
        console.error("Fetch error:", err);
    }
}

// --- 2. CREATE & UPDATE (SUBMIT) ---
document.getElementById('productForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const formData = new FormData();
    const productName = document.getElementById('pName').value;
    const slug = document.getElementById('pSlug').value;
    
    const categorySelect = document.getElementById('pCategory');
    const categorySlug = categorySelect.value; 
    const categoryDisplay = categorySelect.options[categorySelect.selectedIndex].text; 

    // बॅकएंड कंट्रोलरच्या मॅपिंगनुसार कीज् (Keys) सेट केल्या आहेत
    formData.append('product_name', productName);
    formData.append('slug', slug);
    formData.append('category_slug', categorySlug);
    formData.append('category_display', categoryDisplay);
    formData.append('description', document.getElementById('pDescription').value);
    
    const fileInput = document.getElementById('pImageInput');
    if (fileInput.files[0]) {
        formData.append('image', fileInput.files[0]);
    }

    // जर editProdId असेल तर UPDATE (PUT) करा, अन्यथा ADD (POST) करा
    const url = editProdId ? `${API_URL}/update/${editProdId}` : `${API_URL}/add`;
    const method = editProdId ? 'PUT' : 'POST'; 

    try {
        const response = await fetch(url, { method, body: formData });
        const result = await response.json();

        if (result.success) {
            alert(result.message);
            closeProductModal();
            fetchProducts(); 
        } else {
            alert("Error: " + result.error);
        }
    } catch (err) {
        console.error("Submission error:", err);
        alert("Operation failed.");
    }
});

// --- 3. PREPARE EDIT (POPULATE) ---
function prepareEdit(encodedData) {
    const prod = JSON.parse(decodeURIComponent(encodedData));
    
    editProdId = prod.id;
    // फॉर्ममधील लपलेल्या इनपुटमध्ये (pId) देखील व्हॅल्यू सेट केली जेणेकरून आयडी सुरक्षित राहील
    document.getElementById('pId').value = prod.id; 
    document.getElementById('pName').value = prod.product_name;
    document.getElementById('pSlug').value = prod.slug;
    document.getElementById('pCategory').value = prod.category_slug;
    document.getElementById('pDescription').value = prod.description;
    
    const preview = document.getElementById('pModalPreview');
    if (preview) {
        preview.src = `http://localhost:5000${prod.image_url}`;
        preview.style.display = "block";
    }
    
    document.getElementById('p-file-name').innerText = "Change Product Image (Optional)";
    openProductModal();
}

// --- 4. DELETE ---
async function deleteProduct(id) {
    if (!confirm("Are you sure? This will remove the image from the server too.")) return;

    try {
        const response = await fetch(`${API_URL}/delete/${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (result.success) {
            alert(result.message);
            fetchProducts();
        }
    } catch (err) {
        console.error("Delete error:", err);
    }
}

// --- MODAL CONTROLS ---
function openProductModal() { 
    document.getElementById('productModal').style.display = 'flex';
}

function closeProductModal() { 
    document.getElementById('productModal').style.display = 'none';
    document.getElementById('productForm').reset();
    
    // फॉर्म रिसेट करताना लपवलेला आयडी (pId) आणि प्रिव्ह्यू पूर्णपणे क्लिअर करणे
    document.getElementById('pId').value = ""; 
    const preview = document.getElementById('pModalPreview');
    if (preview) {
        preview.src = "";
        preview.style.display = "none";
    }
    document.getElementById('p-file-name').innerText = "Upload Product Image";
    editProdId = null; 
}

// Initial Load
document.addEventListener('DOMContentLoaded', fetchProducts);