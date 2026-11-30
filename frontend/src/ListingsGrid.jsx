
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'https://airbnbclone100.onrender.com/api';

export default function ListingsGrid({ onSelectListing }) {
  const [listings, setListings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchListings = async () => {
      try {
        setError('');

        const response = await axios.get(`${API_URL}/listings`);

        const listingData = Array.isArray(response.data)
          ? response.data
          : response.data.listings || [];

        // Fetch actual review ratings for each listing
        const listingsWithRatings = await Promise.all(
          listingData.map(async (listing) => {
            try {
              const reviewResponse = await axios.get(
                `${API_URL}/reviews/${listing._id}`
              );

              return {
                ...listing,
                averageRating: reviewResponse.data.averageRating,
                totalReviews: reviewResponse.data.totalReviews
              };
            } catch (reviewError) {
              console.error(
                `Could not fetch reviews for listing ${listing._id}:`,
                reviewError
              );

              return {
                ...listing,
                averageRating: 0,
                totalReviews: 0
              };
            }
          })
        );

        setListings(listingsWithRatings);
      } catch (error) {
        console.error('Error fetching listings:', error);
        setError('Unable to load properties. Please try again later.');
        setListings([]);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, []);

  const filteredListings = listings.filter((listing) =>
    (listing.location &&
      listing.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (listing.title &&
      listing.title.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div
      style={{
        fontFamily: 'sans-serif',
        padding: '20px',
        maxWidth: '1200px',
        margin: '0 auto'
      }}
    >
      {/* Search Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: '#f3f4f6',
          padding: '12px 20px',
          borderRadius: '30px',
          maxWidth: '500px',
          margin: '0 auto 40px auto',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}
      >
        <span style={{ marginRight: '12px', fontSize: '18px' }}>🔍</span>

        <input
          type="text"
          placeholder="Search destinations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            border: 'none',
            background: 'transparent',
            width: '100%',
            outline: 'none',
            fontSize: '16px',
            color: '#222222'
          }}
        />
      </div>

      {loading && (
        <h3 style={{ textAlign: 'center', color: '#6b7280' }}>
          Loading properties...
        </h3>
      )}

      {!loading && error && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#b91c1c' }}>
          <h3>{error}</h3>
        </div>
      )}

      {!loading && !error && filteredListings.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
          <h3>
            {listings.length === 0
              ? 'No properties are available yet.'
              : 'No properties found matching your search.'}
          </h3>
        </div>
      )}

      {/* Properties Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '24px'
        }}
      >
        {filteredListings.map((listing) => {
          const imageUrl = Array.isArray(listing.images)
            ? listing.images[0]
            : listing.images;

          return (
            <div
              key={listing._id}
              onClick={() =>
                onSelectListing && onSelectListing(listing)
              }
              style={{
                cursor: 'pointer',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid #ebebeb',
                paddingBottom: '10px'
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '200px',
                  background: '#e5e7eb',
                  overflow: 'hidden'
                }}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={listing.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#6b7280'
                    }}
                  >
                    No image available
                  </div>
                )}
              </div>

              <div style={{ padding: '12px 10px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: '600',
                    fontSize: '15px'
                  }}
                >
                  <span style={{ color: '#222222' }}>
                    {listing.title}
                  </span>

                  <span>
                    {listing.totalReviews > 0
                      ? `⭐ ${listing.averageRating} (${listing.totalReviews})`
                      : 'No ratings yet'}
                  </span>
                </div>

                <p
                  style={{
                    margin: '4px 0',
                    color: '#717171',
                    fontSize: '14px'
                  }}
                >
                  📍 {listing.location}
                </p>

                <p
                  style={{
                    margin: '6px 0 0 0',
                    fontSize: '15px',
                    color: '#222222'
                  }}
                >
                  <strong>${listing.pricePerNight}</strong> night
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
