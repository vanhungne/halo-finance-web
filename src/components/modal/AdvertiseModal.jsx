import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import ImageUploadBoxBase from "../common/ImageUploadBoxBase";
import DateTimePicker from "../common/DateTimePicker";

const AdvertiseModal = ({ open, onOpenChange, mode = "create", initialData = null, onSubmit }) => {
    const isEdit = mode === "edit";

    const [form, setForm] = useState({
        title: "",
        description: "",
        imageUrl: null,
        redirectUrl: "",
        locale: "vi-VN",
        startDate: null,
        endDate: null,
    });

    const [errors, setErrors] = useState({
        title: "",
        description: "",
        imageUrl: "",
        redirectUrl: "",
        startDate: "",
        endDate: "",
    });

    useEffect(() => {
        if (isEdit && initialData) {
            setForm({
                title: initialData.title || "",
                description: initialData.description || "",
                imageUrl: initialData.imageUrl || null,
                redirectUrl: initialData.redirectUrl || "",
                locale: initialData.locale || "vi-VN",
                startDate: convertToDateObject(initialData.startDate),
                endDate: convertToDateObject(initialData.endDate),
            });
        } else if (!isEdit) {
            setForm({
                title: "",
                description: "",
                imageUrl: null,
                redirectUrl: "",
                locale: "vi-VN",
                startDate: null,
                endDate: null,
            });
        }
        // Reset errors khi mở modal
        setErrors({
            title: "",
            description: "",
            imageUrl: "",
            redirectUrl: "",
            startDate: "",
            endDate: ""
        });
    }, [isEdit, initialData, open]);

    const convertToDateObject = (dateInput) => {
        if (!dateInput) return null;
        if (dateInput instanceof Date) {
            return Number.isNaN(dateInput.getTime())
                ? null
                : new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
        }
        const str = String(dateInput).trim();
        if (!str) return null;

        // Định dạng dd/MM/yyyy
        const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (dmyMatch) {
            const d = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
            return Number.isNaN(d.getTime()) ? null : d;
        }

        // Định dạng YYYY-MM-DD
        const ymdOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (ymdOnly) {
            const d = new Date(Number(ymdOnly[1]), Number(ymdOnly[2]) - 1, Number(ymdOnly[3]));
            return Number.isNaN(d.getTime()) ? null : d;
        }

        // Chuỗi ISO DateTimeOffset từ Backend (ví dụ: 2026-12-21T17:00:00+00:00)
        const parsed = new Date(str);
        if (Number.isNaN(parsed.getTime())) return null;
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    };

    // Validate URL format (HTTPS/HTTP external link or internal app:// route for Home Slide Carousel)
    const validateUrl = (url) => {
        if (!url || url.trim() === "") {
            return "Vui lòng nhập liên kết";
        }
        const trimmed = url.trim();
        if (/^app:\/\/[a-z0-9-]+$/i.test(trimmed)) {
            return "";
        }
        try {
            const parsed = new URL(trimmed);
            if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) {
                return "";
            }
            return "Liên kết không hợp lệ. Ví dụ: https://example.com hoặc app://camera";
        } catch {
            return "Liên kết không hợp lệ. Ví dụ: https://example.com hoặc app://camera";
        }
    };

    // Validate all form fields
    const validateForm = () => {
        const newErrors = {
            title: "",
            description: "",
            imageUrl: "",
            redirectUrl: "",
            startDate: "",
            endDate: "",
        };

        // Validate image
        if (!form.imageUrl) {
            newErrors.imageUrl = "Vui lòng chọn hình ảnh";
        }

        // Validate redirect URL
        const urlError = validateUrl(form.redirectUrl);
        if (urlError) {
            newErrors.redirectUrl = urlError;
        }

        // Validate start date
        if (!form.startDate) {
            newErrors.startDate = "Vui lòng chọn ngày bắt đầu";
        }

        // Validate end date
        if (!form.endDate) {
            newErrors.endDate = "Vui lòng chọn ngày kết thúc";
        }

        // Validate dates using existing function
        if (form.startDate && form.endDate) {
            const dateErrors = validateDates(form.startDate, form.endDate);
            if (!dateErrors) {
                // If validateDates returns false, keep the date errors it set
                return false;
            }
        }

        setErrors(newErrors);

        // Return true if no errors
        return !Object.values(newErrors).some(error => error !== "");
    };

    const validateDates = (startDate, endDate) => {
        const newErrors = { ...errors };
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const initialStart = isEdit && initialData ? convertToDateObject(initialData.startDate) : null;
        const earliestAllowedStart = isEdit && initialStart && initialStart < today ? initialStart : today;

        // Validate start date
        if (startDate) {
            const startDateOnly = convertToDateObject(startDate);
            if (!startDateOnly) {
                newErrors.startDate = "Ngày bắt đầu không hợp lệ";
            } else if (startDateOnly < earliestAllowedStart) {
                newErrors.startDate = "Ngày bắt đầu không được là ngày quá khứ";
            } else {
                newErrors.startDate = "";
            }
        }

        // Validate end date
        if (startDate && endDate) {
            const startDateOnly = convertToDateObject(startDate);
            const endDateOnly = convertToDateObject(endDate);

            if (!endDateOnly) {
                newErrors.endDate = "Ngày kết thúc không hợp lệ";
            } else if (startDateOnly && endDateOnly <= startDateOnly) {
                newErrors.endDate = "Ngày kết thúc phải sau ngày bắt đầu";
            } else {
                newErrors.endDate = "";
            }
        }

        setErrors(newErrors);
        return !newErrors.startDate && !newErrors.endDate;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        // Clear error when user types
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
        // Validate URL in real-time if it's the redirectUrl field
        if (name === "redirectUrl" && value.trim() !== "") {
            const urlError = validateUrl(value);
            setErrors((prev) => ({ ...prev, redirectUrl: urlError }));
        }
    };

    const handleDateChange = (name, date) => {
        setForm((prev) => {
            const newForm = { ...prev, [name]: date };
            // Validate ngay khi thay đổi
            if (name === "startDate") {
                validateDates(date, prev.endDate);
            } else if (name === "endDate") {
                validateDates(prev.startDate, date);
            }
            return newForm;
        });
    };

    const handleImageChange = (data) => {
        setForm((prev) => ({ ...prev, imageUrl: data.file }));
        // Clear image error when image is selected
        setErrors((prev) => ({ ...prev, imageUrl: "" }));
    };

    const handleImageDelete = () => {
        setForm((prev) => ({ ...prev, imageUrl: null }));
        setErrors((prev) => ({ ...prev, imageUrl: "Vui lòng chọn hình ảnh" }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validate toàn bộ form trước khi submit
        const isValid = validateForm();
        if (!isValid) {
            return;
        }

        // Gửi Date object trực tiếp để API có thể convert sang ISO
        const submitData = {
            ...form,
            startDate: form.startDate,
            endDate: form.endDate,
        };

        if (onSubmit) onSubmit(submitData);
    };

    // Get today's date for minDate validation (khi sửa quảng cáo đã chạy từ trước, cho phép giữ ngày bắt đầu gốc)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const initialStartDate = isEdit && initialData ? convertToDateObject(initialData.startDate) : null;
    const startMinDate = isEdit && initialStartDate && initialStartDate < today ? initialStartDate : today;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Chỉnh sửa quảng cáo" : "Tạo quảng cáo"}</DialogTitle>
                    <DialogDescription>
                        {isEdit ? "Cập nhật thông tin quảng cáo." : "Thêm thông tin quảng cáo mới."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    {/* Hình ảnh */}
                    <div className="relative my-6">
                        <span className="absolute -top-2 left-2 bg-white px-1 text-xs text-gray-500 z-10">
                            Hình ảnh slide quảng cáo (hiển thị full khung slide)
                        </span>
                        <ImageUploadBoxBase
                            src={
                                form.imageUrl instanceof File
                                    ? URL.createObjectURL(form.imageUrl)
                                    : form.imageUrl || null
                            }
                            onChange={handleImageChange}
                            onDelete={handleImageDelete}
                            className="w-full h-full object-cover"
                        />
                        {errors.imageUrl && (
                            <p className="text-xs text-red-500 mt-1 ml-1">{errors.imageUrl}</p>
                        )}
                    </div>

                    {/* Ngôn ngữ hiển thị */}
                    <div className="relative my-6">
                        <span className="absolute -top-2 left-2 bg-white px-1 text-xs text-gray-500">
                            Ngôn ngữ hiển thị trên app
                        </span>
                        <select
                            name="locale"
                            value={form.locale || "vi-VN"}
                            onChange={handleChange}
                            className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                            <option value="vi-VN">Tiếng Việt</option>
                            <option value="en-US">English</option>
                            <option value="all">Tất cả ngôn ngữ</option>
                        </select>
                    </div>

                    {/* Liên kết */}
                    <div className="relative my-6">
                        <span className="absolute -top-2 left-2 bg-white px-1 text-xs text-gray-500">
                            Liên kết (HTTPS hoặc app://route)
                        </span>
                        <Input
                            name="redirectUrl"
                            value={form.redirectUrl}
                            onChange={handleChange}
                            placeholder="https://example.com hoặc app://camera, app://group-fund"
                            className={errors.redirectUrl ? "border-red-500" : ""}
                        />
                        {errors.redirectUrl && (
                            <p className="text-xs text-red-500 mt-1 ml-1">{errors.redirectUrl}</p>
                        )}
                    </div>

                    {/* Ngày bắt đầu và kết thúc */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                        <DateTimePicker
                            label="Ngày bắt đầu"
                            placeholder="Chọn ngày bắt đầu"
                            value={form.startDate}
                            onChange={(date) => handleDateChange("startDate", date)}
                            minDate={startMinDate}
                            error={errors.startDate}
                            placement="top"
                            align="left"
                        />
                        <DateTimePicker
                            label="Ngày kết thúc"
                            placeholder="Chọn ngày kết thúc"
                            value={form.endDate}
                            onChange={(date) => handleDateChange("endDate", date)}
                            minDate={form.startDate || today}
                            error={errors.endDate}
                            placement="top"
                            align="right"
                        />
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2 mt-6 justify-end mt-6">
                        <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
                            Hủy
                        </Button>
                        <Button
                            variant="secondary"
                            type="submit"
                            disabled={!!errors.startDate || !!errors.endDate}
                        >
                            {isEdit ? "Cập nhật" : "Tạo mới"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default AdvertiseModal;
