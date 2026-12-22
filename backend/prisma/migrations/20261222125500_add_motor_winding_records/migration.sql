-- CreateTable
CREATE TABLE "motor_winding_records" (
    "id" UUID NOT NULL,
    "service_order" TEXT NOT NULL,
    "brand" TEXT,
    "model" TEXT,
    "cv" TEXT,
    "volts" TEXT,
    "amperes" TEXT,
    "rpm" TEXT,
    "hz" TEXT,
    "insulation" TEXT,
    "ip" TEXT,
    "es" TEXT,
    "core_length" TEXT,
    "core_diameter" TEXT,
    "slots" TEXT,
    "no_load_amp" TEXT,
    "pitch" TEXT,
    "turns" TEXT,
    "wire" TEXT,
    "series_connection" TEXT,
    "parallel_connection" TEXT,
    "terminals" TEXT,
    "weight_m" TEXT,
    "group_b" TEXT,
    "coils_per_group" TEXT,
    "notes" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motor_winding_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "motor_winding_records_service_order_idx" ON "motor_winding_records"("service_order");

-- CreateIndex
CREATE INDEX "motor_winding_records_brand_idx" ON "motor_winding_records"("brand");

-- CreateIndex
CREATE INDEX "motor_winding_records_model_idx" ON "motor_winding_records"("model");

-- CreateIndex
CREATE INDEX "motor_winding_records_cv_idx" ON "motor_winding_records"("cv");

-- CreateIndex
CREATE INDEX "motor_winding_records_rpm_idx" ON "motor_winding_records"("rpm");

-- CreateIndex
CREATE INDEX "motor_winding_records_created_at_idx" ON "motor_winding_records"("created_at");

-- AddForeignKey
ALTER TABLE "motor_winding_records" ADD CONSTRAINT "motor_winding_records_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
