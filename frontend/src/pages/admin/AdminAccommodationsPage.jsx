import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ImagePlus, X } from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { formatCurrency, resolveImageUrl } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  category: 'Single Room',
  shortDescription: '',
  description: '',
  maxGuests: 2,
  totalUnits: 1,
  pricePerNight: 1200,
  sizeSqm: 25,
  bedConfiguration: '1 Queen Bed',
  isFeatured: false,
  status: 'Available',
  amenityIds: [],
  imageUrl: '',
};

export default function AdminAccommodationsPage() {
  const { user, resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';

  const [items, setItems] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [imageModalAcc, setImageModalAcc] = useState(null);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [extraImageUrl, setExtraImageUrl] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [accRes, amRes] = await Promise.all([
        accommodationService.getAll({ includeInactive: 'true' }),
        accommodationService.getAmenities(),
      ]);
      setItems(accRes.accommodations || []);
      setAmenities(amRes.amenities || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (acc) => {
    setEditingId(acc.id);
    setForm({
      name: acc.name,
      category: acc.category,
      shortDescription: acc.short_description,
      description: acc.description,
      maxGuests: acc.max_guests,
      totalUnits: acc.total_units,
      pricePerNight: acc.price_per_night,
      sizeSqm: acc.size_sqm || '',
      bedConfiguration: acc.bed_configuration || '',
      isFeatured: Boolean(acc.is_featured),
      status: acc.status,
      amenityIds: (acc.amenities || []).map((a) => a.id),
      imageUrl: '',
    });
    setModalOpen(true);
  };

  const toggleAmenity = (id) => {
    setForm((prev) => ({
      ...prev,
      amenityIds: prev.amenityIds.includes(id)
        ? prev.amenityIds.filter((x) => x !== id)
        : [...prev.amenityIds, id],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      if (editingId) {
        await accommodationService.update(editingId, form);
        setFeedback('Accommodation updated.');
      } else {
        await accommodationService.create(form);
        setFeedback('Accommodation created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete or deactivate this accommodation?')) return;
    try {
      const res = await accommodationService.remove(id);
      setFeedback(res.message);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleImageUpload = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      for (const file of uploadFiles) {
        fd.append('images', file);
      }
      if (extraImageUrl) fd.append('imageUrl', extraImageUrl);
      const res = await accommodationService.uploadImages(imageModalAcc.id, fd);
      setImageModalAcc(res.accommodation);
      setUploadFiles([]);
      setExtraImageUrl('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRemoveImage = async (imgId) => {
    try {
      await accommodationService.deleteImage(imgId);
      setImageModalAcc((prev) => ({
        ...prev,
        images: prev.images.filter((i) => i.id !== imgId),
      }));
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-resort-darkgreen">Accommodation Management</h1>
          <p className="text-sm text-resort-muted">Manage rooms, cottages, villas, unit inventory, pricing, and photos</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Accommodation
        </button>
      </div>

      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <Loader label="Loading accommodations..." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((acc) => (
            <div key={acc.id} className="card-resort overflow-hidden flex flex-col">
              <div className="relative h-48 bg-resort-beige">
                <img
                  src={resolveImageUrl(acc.primary_image)}
                  alt={acc.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <StatusBadge status={acc.status} />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-resort-softgreen">
                      {acc.category}
                    </span>
                    <h3 className="text-xl font-semibold text-resort-darkgreen">{acc.name}</h3>
                  </div>
                  <span className="font-bold text-resort-darkgreen">
                    {formatCurrency(acc.price_per_night, sym)}
                  </span>
                </div>
                <p className="text-xs text-resort-muted line-clamp-2">{acc.short_description}</p>
                <div className="text-xs text-resort-charcoal">
                  Max {acc.max_guests} guests • {acc.total_units} unit(s) • {acc.images?.length || 0} photo(s)
                </div>

                <div className="mt-auto pt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => openEdit(acc)} className="btn-secondary py-1.5 px-3 text-xs">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => setImageModalAcc(acc)} className="btn-secondary py-1.5 px-3 text-xs">
                    <ImagePlus className="h-3.5 w-3.5" /> Photos
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(acc.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5 inline mr-1" /> Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Accommodation' : 'New Accommodation'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-resort" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Category *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-resort">
                {['Single Room', 'Couple Room', 'Family Room', 'Cottage', 'Function Hall', 'VIP'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Short Description *</label>
            <input type="text" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="input-resort" required />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Full Description *</label>
            <textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-resort" required />
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Max Guests *</label>
              <input type="number" min="1" value={form.maxGuests} onChange={(e) => setForm({ ...form, maxGuests: Number(e.target.value) })} className="input-resort" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Total Units *</label>
              <input type="number" min="1" value={form.totalUnits} onChange={(e) => setForm({ ...form, totalUnits: Number(e.target.value) })} className="input-resort" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Price/Night *</label>
              <input type="number" step="0.01" min="1" value={form.pricePerNight} onChange={(e) => setForm({ ...form, pricePerNight: Number(e.target.value) })} className="input-resort" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-resort">
                {['Available', 'Maintenance', 'Inactive'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Size (m²)</label>
              <input type="number" value={form.sizeSqm} onChange={(e) => setForm({ ...form, sizeSqm: e.target.value })} className="input-resort" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Bed Configuration</label>
              <input type="text" value={form.bedConfiguration} onChange={(e) => setForm({ ...form, bedConfiguration: e.target.value })} className="input-resort" />
            </div>
          </div>

          {!editingId && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Primary Image URL (Optional)</label>
              <input type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." className="input-resort" />
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-resort-darkgreen">Amenities</label>
            <div className="grid grid-cols-2 gap-2">
              {amenities.map((am) => (
                <label key={am.id} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.amenityIds.includes(am.id)}
                    onChange={() => toggleAmenity(am.id)}
                  />
                  {am.name}
                </label>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
            Feature on Home Page
          </label>

          <button type="submit" className="btn-primary w-full">
            {editingId ? 'Save Changes' : 'Create Accommodation'}
          </button>
        </form>
      </Modal>

      {/* Photo Manager Modal */}
      <Modal
        isOpen={Boolean(imageModalAcc)}
        onClose={() => setImageModalAcc(null)}
        title={`Photos — ${imageModalAcc?.name || ''}`}
      >
        {imageModalAcc && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(imageModalAcc.images || []).map((img) => (
                <div key={img.id} className="relative rounded-xl overflow-hidden border border-resort-sand h-28">
                  <img src={resolveImageUrl(img.image_url)} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img.id)}
                    className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-rose-600"
                    title="Delete photo"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleImageUpload} className="space-y-3 border-t border-resort-sand pt-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Upload Image Files</label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
                  className="input-resort"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Or Add Image URL</label>
                <input
                  type="url"
                  value={extraImageUrl}
                  onChange={(e) => setExtraImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="input-resort"
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Add Photos
              </button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
