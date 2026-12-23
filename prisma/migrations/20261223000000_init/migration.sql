-- CreateTable
CREATE TABLE "location" (
    "id" SERIAL NOT NULL,
    "external_id" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "timezone" TEXT NOT NULL,
    "sea_distance_km" DOUBLE PRECISION,

    CONSTRAINT "location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forecast_hourly" (
    "location_id" INTEGER NOT NULL,
    "time" TIMESTAMP(0) NOT NULL,
    "is_day" BOOLEAN NOT NULL,
    "weather_code" INTEGER NOT NULL,
    "temperature_2m" DOUBLE PRECISION NOT NULL,
    "snow_depth" DOUBLE PRECISION NOT NULL,
    "wind_speed_10m" DOUBLE PRECISION NOT NULL,
    "wind_direction_10m" DOUBLE PRECISION NOT NULL,
    "wind_gusts_10m" DOUBLE PRECISION NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "forecast_hourly_pkey" PRIMARY KEY ("location_id","time")
);

-- CreateTable
CREATE TABLE "forecast_daily" (
    "location_id" INTEGER NOT NULL,
    "time" DATE NOT NULL,
    "apparent_temperature_max" DOUBLE PRECISION NOT NULL,
    "cloud_cover_mean" DOUBLE PRECISION NOT NULL,
    "precipitation_sum" DOUBLE PRECISION NOT NULL,
    "wind_speed_10m_mean" DOUBLE PRECISION NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "forecast_daily_pkey" PRIMARY KEY ("location_id","time")
);

-- CreateTable
CREATE TABLE "marine_hourly" (
    "location_id" INTEGER NOT NULL,
    "time" TIMESTAMP(0) NOT NULL,
    "wave_height" DOUBLE PRECISION,
    "swell_wave_period" DOUBLE PRECISION,
    "swell_wave_direction" DOUBLE PRECISION,
    "sea_surface_temperature" DOUBLE PRECISION,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "marine_hourly_pkey" PRIMARY KEY ("location_id","time")
);

-- CreateIndex
CREATE UNIQUE INDEX "location_external_id_key" ON "location"("external_id");

-- AddForeignKey
ALTER TABLE "forecast_hourly" ADD CONSTRAINT "forecast_hourly_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "location"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forecast_daily" ADD CONSTRAINT "forecast_daily_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "location"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marine_hourly" ADD CONSTRAINT "marine_hourly_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "location"("id") ON DELETE CASCADE ON UPDATE CASCADE;

