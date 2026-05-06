CREATE TABLE trip_images (
    id UUID PRIMARY KEY,
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    content BYTEA NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_trip_images_trip_id ON trip_images(trip_id);
CREATE INDEX idx_trip_images_trip_id_order ON trip_images(trip_id, display_order, created_at);
