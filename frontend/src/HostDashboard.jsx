
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API_URL = 'https://airbnbclone100.onrender.com/api';

export default function HostDashboard() {
  const [myListings, setMyListings] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(true);

  const [statusMsg, setStatusMsg] = useState({
    text: '',
    isError: false
  });

  const [bookingMsg, setBookingMsg] = useState({
    text: '',
    isError: false
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingSort, setBookingSort] = useState('newest');
  const [editingListingId, setEditingListingId] = useState(null);
  const [savingListing, setSavingListing] = useState(false);
  const [deletingListingId, setDeletingListingId] = useState(null);
  const listingFormRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    pricePerNight: '',
    location: '',
    lat: '',
    lng: '',
    amenities: ''
  });

  // GET HOST LISTINGS
  const fetchHostListings = async () => {
    try {
      const response = await axios.get(`${API_URL}/listings`);

      const savedUser = localStorage.getItem('user');

      if (!savedUser) {
        setMyListings([]);
        return;
      }

      const user = JSON.parse(savedUser);

      const userId = user.id || user._id;

      const hostedProperties = response.data.filter(item => {
        const hostId =
          typeof item.host === 'object'
            ? item.host?._id
            : item.host;

        return hostId?.toString() === userId?.toString();
      });

      setMyListings(hostedProperties);

    } catch (error) {
      console.error('Error fetching host listings:', error);
    } finally {
      setLoading(false);
    }
  };

  // GET BOOKINGS FOR LOGGED-IN HOST
  const fetchHostBookings = async () => {
    try {
      setBookingsLoading(true);

      const token = localStorage.getItem('token');

      if (!token) {
        setBookingMsg({
          text: 'Please log in again to view your bookings.',
          isError: true
        });
        return;
      }

      const response = await axios.get(
        `${API_URL}/bookings/host-bookings`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setBookings(response.data || []);

      setBookingMsg({
        text: '',
        isError: false
      });

    } catch (error) {
      console.error('Error fetching host bookings:', error);

      setBookingMsg({
        text:
          error.response?.data?.message ||
          'Unable to load bookings. Please try again.',
        isError: true
      });

    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    fetchHostListings();
    fetchHostBookings();
  }, []);

  // FORM INPUT HANDLERS
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  // CREATE A NEW LISTING OR UPDATE AN EXISTING LISTING
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('token');

    if (!token) {
      setStatusMsg({
        text: 'Please log in again.',
        isError: true
      });
      return;
    }

    // A new listing requires an image. When editing, the existing image
    // remains unchanged unless a replacement image is selected.
    if (!editingListingId && !selectedFile) {
      setStatusMsg({
        text: 'Please select an image file!',
        isError: true
      });
      return;
    }

    const dataStream = new FormData();
    dataStream.append('title', formData.title);
    dataStream.append('description', formData.description);
    dataStream.append('pricePerNight', formData.pricePerNight);
    dataStream.append('location', formData.location);
    dataStream.append('lat', formData.lat);
    dataStream.append('lng', formData.lng);
    dataStream.append('amenities', formData.amenities);

    if (selectedFile) {
      dataStream.append('image', selectedFile);
    }

    try {
      setSavingListing(true);
      setStatusMsg({
        text: editingListingId ? 'Updating property...' : 'Uploading property...',
        isError: false
      });

      const requestConfig = {
        headers: {
          Authorization: `Bearer ${token}`
        }
      };

      if (editingListingId) {
        await axios.put(
          `${API_URL}/listings/${editingListingId}`,
          dataStream,
          requestConfig
        );

        setStatusMsg({
          text: 'Listing updated successfully!',
          isError: false
        });
      } else {
        await axios.post(
          `${API_URL}/listings`,
          dataStream,
          requestConfig
        );

        setStatusMsg({
          text: 'Listing successfully published!',
          isError: false
        });
      }

      setFormData({
        title: '',
        description: '',
        pricePerNight: '',
        location: '',
        lat: '',
        lng: '',
        amenities: ''
      });
      setSelectedFile(null);
      setEditingListingId(null);
      e.currentTarget.reset();

      await fetchHostListings();
    } catch (error) {
      setStatusMsg({
        text:
          error.response?.data?.message ||
          (editingListingId ? 'Failed to update listing.' : 'Failed to publish listing.'),
        isError: true
      });
    } finally {
      setSavingListing(false);
    }
  };

  // LOAD A LISTING INTO THE FORM FOR EDITING
  const handleEditClick = (listing) => {
    setEditingListingId(listing._id);

    setFormData({
      title: listing.title || '',
      description: listing.description || '',
      pricePerNight: listing.pricePerNight ?? '',
      location: listing.location || '',
      lat: listing.coordinates?.lat ?? '',
      lng: listing.coordinates?.lng ?? '',
      amenities: Array.isArray(listing.amenities)
        ? listing.amenities.join(', ')
        : (listing.amenities || '')
    });

    setSelectedFile(null);
    setStatusMsg({
      text: 'Edit the property details and click Update Listing.',
      isError: false
    });

    listingFormRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };

  // CANCEL THE CURRENT EDIT
  const handleCancelEdit = () => {
    setEditingListingId(null);
    setFormData({
      title: '',
      description: '',
      pricePerNight: '',
      location: '',
      lat: '',
      lng: '',
      amenities: ''
    });
    setSelectedFile(null);
    setStatusMsg({ text: '', isError: false });

    const fileInput = document.getElementById('listing-image-input');
    if (fileInput) fileInput.value = '';
  };

  // DELETE A LISTING
  const handleDeleteListing = async (listingId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this property listing? This action cannot be undone.'
    );

    if (!confirmed) return;

    const token = localStorage.getItem('token');

    if (!token) {
      setStatusMsg({
        text: 'Please log in again.',
        isError: true
      });
      return;
    }

    try {
      setDeletingListingId(listingId);

      await axios.delete(`${API_URL}/listings/${listingId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (editingListingId === listingId) {
        handleCancelEdit();
      }

      setStatusMsg({
        text: 'Listing deleted successfully.',
        isError: false
      });

      await fetchHostListings();
    } catch (error) {
      setStatusMsg({
        text: error.response?.data?.message || 'Failed to delete listing.',
        isError: true
      });
    } finally {
      setDeletingListingId(null);
    }
  };

  // CANCEL A BOOKING (INSTANT BOOKINGS ARE ALREADY CONFIRMED)
  const handleBookingStatus = async (bookingId) => {
    const token = localStorage.getItem('token');

    if (!token) {
      return setBookingMsg({
        text: 'Please log in again.',
        isError: true
      });
    }

    const isConfirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    );

    if (!isConfirmed) return;

    try {
      setBookingMsg({ text: '', isError: false });

      await axios.patch(
        `${API_URL}/bookings/${bookingId}/status`,
        { status: 'cancelled' },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setBookingMsg({
        text: 'Booking cancelled successfully!',
        isError: false
      });

      await fetchHostBookings();
    } catch (error) {
      setBookingMsg({
        text: error.response?.data?.message || 'Unable to cancel booking.',
        isError: true
      });
    }
  };

  // BOOKING COUNTS
  const totalBookings = bookings.length;

  const confirmedBookings = bookings.filter(
    booking => booking.status === 'confirmed'
  ).length;


  const cancelledBookings = bookings.filter(
    booking => booking.status === 'cancelled'
  ).length;

  // SEARCH, FILTER, AND SORT BOOKINGS
  const filteredBookings = bookings
    .filter((booking) => {
      if (bookingFilter !== 'all' && booking.status !== bookingFilter) {
        return false;
      }

      const guest = booking.guest || {};
      const listing = booking.listing || {};
      const searchText = [
        guest.name,
        guest.email,
        listing.title,
        listing.location
      ].filter(Boolean).join(' ').toLowerCase();

      return searchText.includes(bookingSearch.trim().toLowerCase());
    })
    .sort((a, b) => {
      const dateA = new Date(a.startDate).getTime();
      const dateB = new Date(b.startDate).getTime();

      return bookingSort === 'oldest' ? dateA - dateB : dateB - dateA;
    });

  // DATE FORMATTER
  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  // BOOKING STATUS STYLE
  const getStatusStyle = (status) => {
    const styles = {
      confirmed: {
        background: '#dcfce7',
        color: '#166534'
      },
      cancelled: {
        background: '#fee2e2',
        color: '#991b1b'
      }
    };

    return styles[status] || {
      background: '#f3f4f6',
      color: '#374151'
    };
  };

  return (
    <div
      style={{
        padding: '0 40px',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'sans-serif'
      }}
    >
      <h2>Host Control Dashboard</h2>

      <p style={{ color: '#717171' }}>
        Manage your properties and guest bookings from one place.
      </p>

      {/* BOOKING OVERVIEW */}
      <section style={{ marginBottom: '40px' }}>
        <h3>Booking Overview</h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '15px'
          }}
        >
          {[
            { label: 'Total Bookings', value: totalBookings, color: '#222' },
            { label: 'Confirmed', value: confirmedBookings, color: '#16a34a' },
            { label: 'Cancelled', value: cancelledBookings, color: '#dc2626' }
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: '22px',
                border: '1px solid #ebebeb',
                borderRadius: '12px',
                background: '#fff',
                boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
              }}
            >
              <p style={{ margin: 0, color: '#717171', fontSize: '14px' }}>
                {item.label}
              </p>

              <h2
                style={{
                  margin: '10px 0 0',
                  fontSize: '28px',
                  color: item.color
                }}
              >
                {bookingsLoading ? '...' : item.value}
              </h2>
            </div>
          ))}
        </div>
      </section>

      {/* HOST BOOKINGS */}
      <section style={{ marginBottom: '45px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <h3>Guest Bookings ({totalBookings})</h3>

          <button
            onClick={fetchHostBookings}
            disabled={bookingsLoading}
            style={{
              padding: '9px 15px',
              background: '#fff',
              border: '1px solid #ddd',
              borderRadius: '7px',
              cursor: bookingsLoading ? 'not-allowed' : 'pointer',
              opacity: bookingsLoading ? 0.6 : 1
            }}
          >
            {bookingsLoading ? 'Refreshing...' : 'Refresh Bookings'}
          </button>
        </div>

        {bookingMsg.text && (
          <p
            style={{
              color: bookingMsg.isError ? '#dc2626' : '#16a34a',
              fontWeight: '600'
            }}
          >
            {bookingMsg.text}
          </p>
        )}

        {!bookingsLoading && bookings.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '12px',
              margin: '18px 0'
            }}
          >
            <input
              type="search"
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              placeholder="Search guest or property..."
              aria-label="Search bookings"
              style={inputStyle}
            />

            <select
              value={bookingFilter}
              onChange={(e) => setBookingFilter(e.target.value)}
              aria-label="Filter bookings by status"
              style={inputStyle}
            >
              <option value="all">All bookings</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              value={bookingSort}
              onChange={(e) => setBookingSort(e.target.value)}
              aria-label="Sort bookings by check-in date"
              style={inputStyle}
            >
              <option value="newest">Check-in: Newest first</option>
              <option value="oldest">Check-in: Earliest first</option>
            </select>
          </div>
        )}

        {bookingsLoading ? (
          <p>Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <div
            style={{
              padding: '30px',
              textAlign: 'center',
              background: '#f9fafb',
              border: '1px solid #ebebeb',
              borderRadius: '12px'
            }}
          >
            <h3>No bookings yet</h3>
            <p style={{ color: '#717171' }}>
              Guest bookings for your properties will appear here.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '15px'
            }}
          >
            {filteredBookings.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  background: '#f9fafb',
                  border: '1px solid #ebebeb',
                  borderRadius: '12px',
                  color: '#717171'
                }}
              >
                No bookings match your search or selected filter.
                <div style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingSearch('');
                      setBookingFilter('all');
                    }}
                    style={{
                      padding: '8px 13px',
                      background: '#fff',
                      border: '1px solid #ddd',
                      borderRadius: '7px',
                      cursor: 'pointer'
                    }}
                  >
                    Clear search and filters
                  </button>
                </div>
              </div>
            ) : filteredBookings.map((booking) => {
              const guest = booking.guest || {};
              const listing = booking.listing || {};

              const statusStyle = getStatusStyle(booking.status);

              return (
                <div
                  key={booking._id}
                  style={{
                    border: '1px solid #ebebeb',
                    borderRadius: '12px',
                    padding: '20px',
                    background: '#fff',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: '17px' }}>
                      {listing.title || 'Property unavailable'}
                    </h4>

                    <span
                      style={{
                        ...statusStyle,
                        padding: '6px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '700',
                        textTransform: 'capitalize'
                      }}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '15px',
                      marginTop: '18px'
                    }}
                  >
                    <div>
                      <p style={{ color: '#717171', fontSize: '12px', margin: 0 }}>
                        GUEST
                      </p>
                      <strong>{guest.name || 'Guest'}</strong>
                      <p style={{ fontSize: '13px', color: '#717171', margin: '4px 0' }}>
                        {guest.email || 'Email unavailable'}
                      </p>
                    </div>

                    <div>
                      <p style={{ color: '#717171', fontSize: '12px', margin: 0 }}>
                        PROPERTY LOCATION
                      </p>
                      <strong>{listing.location || 'N/A'}</strong>
                    </div>

                    <div>
                      <p style={{ color: '#717171', fontSize: '12px', margin: 0 }}>
                        CHECK-IN
                      </p>
                      <strong>{formatDate(booking.startDate)}</strong>
                    </div>

                    <div>
                      <p style={{ color: '#717171', fontSize: '12px', margin: 0 }}>
                        CHECK-OUT
                      </p>
                      <strong>{formatDate(booking.endDate)}</strong>
                    </div>

                    <div>
                      <p style={{ color: '#717171', fontSize: '12px', margin: 0 }}>
                        TOTAL AMOUNT
                      </p>
                      <strong>
                        ${Number(booking.totalPrice || 0).toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>

                  {booking.status !== 'cancelled' && (
                    <div
                      style={{
                        display: 'flex',
                        gap: '10px',
                        marginTop: '20px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <button
                        onClick={() => handleBookingStatus(booking._id)}
                        style={{
                          background: '#fff',
                          color: '#dc2626',
                          border: '1px solid #dc2626',
                          padding: '9px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CREATE LISTING + HOST PROPERTIES */}
      <div
        style={{
          display: 'flex',
          gap: '40px',
          flexWrap: 'wrap'
        }}
      >
        {/* LEFT COLUMN: CREATE LISTING */}
        <div
          ref={listingFormRef}
          style={{
            flex: '1',
            minWidth: '320px',
            background: '#f9fafb',
            padding: '25px',
            borderRadius: '12px',
            border: '1px solid #ebebeb',
            scrollMarginTop: '24px'
          }}
        >
          <h3>{editingListingId ? 'Edit Your Listing' : 'List a New Space'}</h3>

          <form
            onSubmit={handleFormSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="Property Title"
              style={inputStyle}
            />

            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              placeholder="Description"
              style={{ ...inputStyle, height: '60px' }}
            />

            <div
              style={{
                background: '#fff',
                padding: '10px',
                borderRadius: '6px',
                border: '1px solid #ccc'
              }}
            >
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  color: '#4b5563',
                  marginBottom: '5px'
                }}
              >
                CHOOSE PHOTO FILE
              </label>

              <input
                type="file"
                accept="image/*"
                id="listing-image-input"
                onChange={handleFileChange}
                required={!editingListingId}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <input
                type="number"
                name="pricePerNight"
                value={formData.pricePerNight}
                onChange={handleInputChange}
                required
                placeholder="Price / Night ($)"
                style={{ ...inputStyle, flex: 1 }}
              />

              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                required
                placeholder="Location Name"
                style={{ ...inputStyle, flex: 1 }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <input
                type="number"
                step="any"
                name="lat"
                value={formData.lat}
                onChange={handleInputChange}
                required
                placeholder="Latitude"
                style={{ ...inputStyle, flex: 1 }}
              />

              <input
                type="number"
                step="any"
                name="lng"
                value={formData.lng}
                onChange={handleInputChange}
                required
                placeholder="Longitude"
                style={{ ...inputStyle, flex: 1 }}
              />
            </div>

            <input
              type="text"
              name="amenities"
              value={formData.amenities}
              onChange={handleInputChange}
              placeholder="Amenities (Wifi, AC)"
              style={inputStyle}
            />

            <button
              type="submit"
              style={{
                backgroundColor: '#ff385c',
                color: '#fff',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {savingListing
                ? (editingListingId ? 'Updating...' : 'Publishing...')
                : (editingListingId ? 'Update Listing' : 'Publish Listing')}
            </button>

            {editingListingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={savingListing}
                style={{
                  background: '#fff',
                  color: '#555',
                  border: '1px solid #ccc',
                  padding: '12px',
                  borderRadius: '6px',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Cancel Edit
              </button>
            )}
          </form>

          {statusMsg.text && (
            <p
              style={{
                textAlign: 'center',
                marginTop: '14px',
                fontWeight: '600',
                color: statusMsg.isError ? '#ef4444' : '#10b981'
              }}
            >
              {statusMsg.text}
            </p>
          )}
        </div>

        {/* RIGHT COLUMN: HOST LISTINGS */}
        <div style={{ flex: '1.5', minWidth: '360px' }}>
          <h3>Your Live Properties ({myListings.length})</h3>

          {loading ? (
            <p>Loading properties...</p>
          ) : myListings.length === 0 ? (
            <p style={{ color: '#717171' }}>
              You haven't published any properties yet.
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '15px'
              }}
            >
              {myListings.map((list) => (
                <div
                  key={list._id}
                  style={{
                    display: 'flex',
                    gap: '15px',
                    border: '1px solid #ebebeb',
                    padding: '15px',
                    borderRadius: '12px',
                    alignItems: 'center',
                    background: '#fff',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                  }}
                >
                  <div
                    style={{
                      width: '110px',
                      height: '80px',
                      borderRadius: '8px',
                      overflow: 'hidden'
                    }}
                  >
                    <img
                      src={
                        Array.isArray(list.images)
                          ? list.images[0]
                          : list.images
                      }
                      alt={list.title}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                      onError={(e) => {
                        e.target.src = 'https://unsplash.com';
                      }}
                    />
                  </div>

                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 4px', fontSize: '16px' }}>
                      {list.title}
                    </h4>

                    <p style={{ margin: 0, fontSize: '13px', color: '#717171' }}>
                      {list.location} • ${list.pricePerNight} / night
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      alignItems: 'stretch'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: '#10b981',
                        background: '#ecfdf5',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontWeight: '600',
                        textAlign: 'center'
                      }}
                    >
                      Live
                    </span>

                    <button
                      type="button"
                      onClick={() => handleEditClick(list)}
                      style={{
                        background: '#2563eb',
                        color: '#fff',
                        border: 'none',
                        padding: '7px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer'
                      }}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteListing(list._id)}
                      disabled={deletingListingId === list._id}
                      style={{
                        background: '#fff',
                        color: '#dc2626',
                        border: '1px solid #dc2626',
                        padding: '7px 12px',
                        borderRadius: '6px',
                        cursor: deletingListingId === list._id ? 'not-allowed' : 'pointer',
                        opacity: deletingListingId === list._id ? 0.6 : 1
                      }}
                    >
                      {deletingListingId === list._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '10px',
  borderRadius: '6px',
  border: '1px solid #ccc',
  boxSizing: 'border-box'
};
