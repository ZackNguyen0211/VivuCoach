-- Realistic ViVuCoach demo data
insert into public.operators (id, code, name, hotline, description, rating, review_count_label, fleet_highlight, status)
values
  ('10000000-0000-0000-0000-000000000001','OP-FUTA','Phương Trang (FUTA Bus Lines)','19006067','Mạng lưới bao phủ 63 tỉnh thành, xuất bến đúng giờ, tần suất 15 phút/chuyến.',4.9,'120k+','Hơn 1.200 xe giường nằm','ACTIVE'),
  ('10000000-0000-0000-0000-000000000002','OP-TBUOI','Thành Bưởi Limousine','19006079','Chuyên cơ mặt đất tuyến Sài Gòn - Đà Lạt - Cần Thơ, dịch vụ tiếp viên 5 sao.',4.8,'85k+','Cabin Cung Điện VIP','ACTIVE'),
  ('10000000-0000-0000-0000-000000000003','OP-SAOVIET','Sao Việt Express','19006746','Đơn vị dẫn đầu tuyến Hà Nội - Lào Cai - Sa Pa, phòng nằm riêng tư cặp đôi.',4.9,'42k+','Xe chạy đường cao tốc','ACTIVE'),
  ('10000000-0000-0000-0000-000000000004','OP-KUMHO','Kumho Samco Express','19006746','Tuyến liên tỉnh trọng điểm miền Nam với xe ghế ngả tiện nghi.',4.7,'18k+','Ghế ngả thư giãn','ACTIVE'),
  ('10000000-0000-0000-0000-000000000005','OP-HOAMAI','Hoa Mai Limousine','19009227','Đón trả trung tâm TP.HCM và TP. Vũng Tàu, xuất bến liên tục mỗi 15 phút.',4.8,'64k+','Limousine đón tận nhà','ACTIVE'),
  ('10000000-0000-0000-0000-000000000006','OP-HAIVAN','Hải Vân Royal Limousine','19006763','Nhà xe Limousine cao cấp phục vụ miền Trung.',4.6,'9k+','Phòng riêng cao cấp','PENDING_APPROVAL')
on conflict (id) do update set name=excluded.name, hotline=excluded.hotline, description=excluded.description,
  rating=excluded.rating, review_count_label=excluded.review_count_label, fleet_highlight=excluded.fleet_highlight, status=excluded.status;

insert into public.locations (id, province_name, station_name, address, type)
values
  ('20000000-0000-0000-0000-000000000001','TP. Hồ Chí Minh','Bến xe Miền Đông mới','501 Hoàng Hữu Nam, TP. Thủ Đức','BOTH'),
  ('20000000-0000-0000-0000-000000000002','TP. Hồ Chí Minh','VP Hàng Xanh','486 Điện Biên Phủ, Bình Thạnh','PICKUP'),
  ('20000000-0000-0000-0000-000000000003','Đà Lạt (Lâm Đồng)','Bến xe Liên tỉnh Đà Lạt','01 Tô Hiến Thành, Phường 3, Đà Lạt','BOTH'),
  ('20000000-0000-0000-0000-000000000004','Đà Lạt (Lâm Đồng)','VP Phan Bội Châu','55 Phan Bội Châu, Phường 1, Đà Lạt','DROPOFF'),
  ('20000000-0000-0000-0000-000000000005','Phan Thiết (Bình Thuận)','Bến xe Bắc Phan Thiết','Nguyễn Đình Chiểu, Hàm Tiến','BOTH'),
  ('20000000-0000-0000-0000-000000000006','Nha Trang (Khánh Hòa)','Bến xe Phía Nam Nha Trang','Km6 Đường 23/10, Vĩnh Trung','BOTH'),
  ('20000000-0000-0000-0000-000000000007','Vũng Tàu (BR-VT)','Bến xe Vũng Tàu','Nam Kỳ Khởi Nghĩa, Phường Thắng Tam','BOTH'),
  ('20000000-0000-0000-0000-000000000008','Hà Nội','Bến xe Mỹ Đình','Lê Đức Thọ, Nam Từ Liêm','BOTH'),
  ('20000000-0000-0000-0000-000000000009','Sa Pa (Lào Cai)','Bến xe Trung tâm Sa Pa','Quốc lộ 4D, Sa Pa','BOTH'),
  ('20000000-0000-0000-0000-000000000010','Hà Giang','Bến xe Khách Hà Giang','Đường 19/5, Phường Nguyễn Trãi','BOTH'),
  ('20000000-0000-0000-0000-000000000011','Đà Nẵng','Bến xe Trung tâm Đà Nẵng','Tôn Đức Thắng, Liên Chiểu','BOTH')
on conflict (id) do update set province_name=excluded.province_name, station_name=excluded.station_name,
  address=excluded.address, type=excluded.type;

insert into public.routes (id, operator_id, departure_province, destination_province, estimated_duration_minutes, base_price,
  highway_note, coach_label, badge_text, is_hot, description, image_url, amenities, daily_trips_count)
values
  ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','TP. Hồ Chí Minh','Đà Lạt (Lâm Đồng)',390,290000,'Cao tốc Dầu Giây','Xe Cung Điện 22/36','Tuyến Hot Nhất',true,'Đón trả linh hoạt tại Bến xe Miền Đông mới và trung tâm Đà Lạt, hỗ trợ trung chuyển miễn phí.','https://images.unsplash.com/photo-1544620347-c4fd4a3d5957', '[{"icon":"wifi","label":"WiFi tốc độ cao"},{"icon":"power","label":"Cổng sạc Type-C"},{"icon":"water_drop","label":"Nước suối & khăn"}]'::jsonb,28),
  ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','TP. Hồ Chí Minh','Phan Thiết (Bình Thuận)',165,180000,'Cao tốc Dầu Giây - Phan Thiết','Limousine Massage','Cao tốc thông suốt',false,'Ghế ngả thương gia bọc da, massage đa điểm và đón trả tuyến Mũi Né.','https://images.unsplash.com/photo-1570125909232-eb263c188f7e','[{"icon":"airline_seat_recline_extra","label":"Ghế Massage VIP"},{"icon":"shield","label":"Bảo hiểm trọn gói"}]'::jsonb,34),
  ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003','TP. Hồ Chí Minh','Nha Trang (Khánh Hòa)',435,320000,'Cao tốc Cam Lâm','Chuyên Cơ Mặt Đất','Cabin 22 Phòng VIP',false,'Không gian riêng tư, rèm kín và nệm cao cấp cho hành trình đêm.','https://images.unsplash.com/photo-1541410965313-d53b3c16ef17','[{"icon":"tv","label":"Smart TV"},{"icon":"headphones","label":"Tai nghe khử ồn"}]'::jsonb,22),
  ('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000005','TP. Hồ Chí Minh','Vũng Tàu (BR-VT)',120,160000,'Cao tốc Long Thành','Limousine VIP','Đón trả tận nhà',false,'Xe đón trả tận nơi nội thành TP.HCM và trung tâm Vũng Tàu.','https://images.unsplash.com/photo-1544620347-c4fd4a3d5957','[{"icon":"flight_takeoff","label":"Đón tại Sân Bay"},{"icon":"schedule","label":"15 phút/chuyến"}]'::jsonb,45),
  ('30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000003','Hà Nội','Sa Pa (Lào Cai)',330,350000,'Cao tốc Nội Bài - Lào Cai','Cabin Cung Điện','Cabin Đôi Tình Yêu',true,'Phòng riêng kính Panorama ngắm đèo Hoàng Liên Sơn.','https://images.unsplash.com/photo-1494515843206-f3117d3f3b57','[{"icon":"wc","label":"Toilet trên xe"},{"icon":"landscape","label":"Cửa sổ Panorama"}]'::jsonb,30),
  ('30000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000001','Hà Nội','Hà Giang',360,300000,'Cao tốc Tuyên Quang','Cung Điện Ánh Sáng','Khám Phá Đông Bắc',false,'Giảm xóc khí nén êm ái, đón tại phố cổ Hà Nội.','https://images.unsplash.com/photo-1530789253388-582c481c54b0','[{"icon":"two_wheeler","label":"Điểm thuê xe máy"},{"icon":"hotel","label":"Đón khách sạn"}]'::jsonb,18)
on conflict (id) do update set departure_province=excluded.departure_province,destination_province=excluded.destination_province,
  estimated_duration_minutes=excluded.estimated_duration_minutes,base_price=excluded.base_price,description=excluded.description;

insert into public.route_stops (id, route_id, location_id, stop_type, offset_minutes, station_name, address)
values
  ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','PICKUP',0,'VP Hàng Xanh','486 Điện Biên Phủ, P.21, Bình Thạnh'),
  ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','PICKUP',30,'Bến xe Miền Đông Mới','501 Hoàng Hữu Nam, Long Bình, TP. Thủ Đức'),
  ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','DROPOFF',390,'Bến xe Liên tỉnh Đà Lạt','01 Tô Hiến Thành, Phường 3, Đà Lạt'),
  ('40000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000004','DROPOFF',410,'VP Phan Bội Châu','55 Phan Bội Châu, Phường 1, Đà Lạt'),
  ('40000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','PICKUP',0,'Bến xe Miền Đông Mới','501 Hoàng Hữu Nam, TP. Thủ Đức'),
  ('40000000-0000-0000-0000-000000000006','30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000005','DROPOFF',165,'Bến xe Bắc Phan Thiết','Nguyễn Đình Chiểu, Hàm Tiến'),
  ('40000000-0000-0000-0000-000000000007','30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','PICKUP',0,'Bến xe Miền Đông Mới','501 Hoàng Hữu Nam, TP. Thủ Đức'),
  ('40000000-0000-0000-0000-000000000008','30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000006','DROPOFF',435,'Bến xe Phía Nam Nha Trang','Km6 Đường 23/10, Vĩnh Trung'),
  ('40000000-0000-0000-0000-000000000009','30000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000008','PICKUP',0,'Bến xe Mỹ Đình','Lê Đức Thọ, Nam Từ Liêm'),
  ('40000000-0000-0000-0000-000000000010','30000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000009','DROPOFF',330,'Bến xe Trung tâm Sa Pa','Quốc lộ 4D, Sa Pa')
on conflict (id) do update set stop_type=excluded.stop_type,offset_minutes=excluded.offset_minutes,
  station_name=excluded.station_name,address=excluded.address;

insert into public.coaches (id, operator_id, license_plate, coach_type, seat_layout_json, status)
values
  ('50000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','51B-298.12','LIMOUSINE_22','{"decks":2,"rows_per_deck":11}'::jsonb,'ACTIVE'),
  ('50000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','51B-441.09','SLEEPER_36','{"decks":2,"rows":18}'::jsonb,'ACTIVE'),
  ('50000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004','51B-882.01','SEATER_45','{"decks":1,"rows":15}'::jsonb,'ACTIVE'),
  ('50000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000003','29B-772.05','LIMOUSINE_22','{"decks":2,"rows_per_deck":11}'::jsonb,'ACTIVE'),
  ('50000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000003','29B-451.88','SLEEPER_36','{"decks":2,"rows":18}'::jsonb,'ACTIVE')
on conflict (id) do update set license_plate=excluded.license_plate,coach_type=excluded.coach_type,
  seat_layout_json=excluded.seat_layout_json,status=excluded.status;

insert into public.trips (id, trip_code, route_id, coach_id, departure_time, arrival_time, ticket_price, status)
values
  ('60000000-0000-0000-0000-000000000001','TRIP-DL-2200','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','2026-11-20 22:00:00+07','2026-11-21 04:30:00+07',450000,'BOARDING'),
  ('60000000-0000-0000-0000-000000000002','TRIP-DL-2300','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000002','2026-11-20 23:00:00+07','2026-11-21 05:15:00+07',340000,'SCHEDULED'),
  ('60000000-0000-0000-0000-000000000003','TRIP-DL-0800','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000004','2026-11-21 08:00:00+07','2026-11-21 14:30:00+07',260000,'SCHEDULED'),
  ('60000000-0000-0000-0000-000000000004','TRIP-NT-2130','30000000-0000-0000-0000-000000000003','50000000-0000-0000-0000-000000000005','2026-11-20 21:30:00+07','2026-11-21 05:00:00+07',420000,'ON_ROUTE'),
  ('60000000-0000-0000-0000-000000000005','TRIP-SP-2200','30000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-000000000006','2026-11-21 22:00:00+07','2026-11-22 03:30:00+07',350000,'SCHEDULED')
on conflict (id) do update set departure_time=excluded.departure_time,arrival_time=excluded.arrival_time,
  ticket_price=excluded.ticket_price,status=excluded.status;

insert into public.bookings (id, booking_code, trip_id, customer_name, customer_phone, customer_email,
  pickup_stop_id, dropoff_stop_id, total_amount, status, qr_token, expired_at)
values
  ('70000000-0000-0000-0000-000000000001','VVC-261118-8892','60000000-0000-0000-0000-000000000001','Nguyễn Hà Thành','0912 345 678','thanh.nguyen@gmail.com','40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003',900000,'PAID','eyJhbGciOiJIUzI1NiJ9.VVC-261118-8892.SIG',null),
  ('70000000-0000-0000-0000-000000000002','VVC-261118-8893','60000000-0000-0000-0000-000000000001','Trần Hoàng Long','0988 112 334','hoanglong@gmail.com','40000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000004',450000,'PAID','VVC-261118-8893-TOKEN',null),
  ('70000000-0000-0000-0000-000000000003','VVC-261118-8901','60000000-0000-0000-0000-000000000001','Lê Minh Châu','0903 556 778','minhchau@gmail.com','40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003',450000,'CHECKED_IN','VVC-261118-8901-TOKEN',null),
  ('70000000-0000-0000-0000-000000000004','VVC-261118-8915','60000000-0000-0000-0000-000000000001','Phạm Quốc Anh','0937 889 001','quocanh@gmail.com','40000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000004',450000,'PENDING','VVC-261118-8915-TOKEN','2026-11-20 22:10:00+07')
on conflict (id) do update set status=excluded.status,expired_at=excluded.expired_at,total_amount=excluded.total_amount;

insert into public.booking_seats (booking_id, trip_id, seat_code, price)
values
  ('70000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','A03',450000),
  ('70000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','A04',450000),
  ('70000000-0000-0000-0000-000000000002','60000000-0000-0000-0000-000000000001','A02',450000),
  ('70000000-0000-0000-0000-000000000003','60000000-0000-0000-0000-000000000001','B01',450000),
  ('70000000-0000-0000-0000-000000000004','60000000-0000-0000-0000-000000000001','B04',450000)
on conflict do nothing;

insert into public.payments (booking_id, provider, transaction_id, amount, status, paid_at)
values
  ('70000000-0000-0000-0000-000000000001','CASH','CASH-20261118-4421',900000,'PAID','2026-11-18 17:15:08+07'),
  ('70000000-0000-0000-0000-000000000002','CASH','CASH-20261118-4422',450000,'PAID','2026-11-18 18:20:12+07'),
  ('70000000-0000-0000-0000-000000000003','CASH','CASH-20261118-4423',450000,'PAID','2026-11-18 19:05:44+07')
on conflict do nothing;

insert into public.testimonials (id, customer_name, initials, route_info, rating, comment)
values
  ('90000000-0000-0000-0000-000000000001','Trần Hoàng Long','TH','Tuyến: Sài Gòn ⇄ Đà Lạt (Limousine 22 phòng)',5,'Đi công tác gấp lên Đà Lạt, mình đặt vé rồi thanh toán tiền mặt cho nhà xe. Cabin riêng tư cực êm.'),
  ('90000000-0000-0000-0000-000000000002','Nguyễn Mai Anh','MA','Tuyến: Sài Gòn ⇄ Phan Thiết Mũi Né',5,'Chọn đúng số giường trên sơ đồ ghế trực tiếp. Giữ chỗ 10 phút thanh toán rất yên tâm.'),
  ('90000000-0000-0000-0000-000000000003','Đỗ Văn Minh','ĐV','Tuyến: Hà Nội ⇄ Sa Pa (Cabin VIP)',5,'Lần đầu đặt vé khi chưa đăng nhập, sau đó login bằng Google thấy hệ thống tự động đồng bộ vé vào mục Vé của tôi.')
on conflict (id) do update set customer_name=excluded.customer_name,route_info=excluded.route_info,rating=excluded.rating,comment=excluded.comment;

insert into public.admin_payouts (id, settlement_code, operator_id, bank_info, cycle_label, total_bookings, gross_amount, platform_fee, refund_deduction, net_payout, payment_gateway_match, status)
values
  ('a0000000-0000-0000-0000-000000000001','STL-202611-W3-FUTA','10000000-0000-0000-0000-000000000001','Vietcombank • 0071000889999','11/11/2026 - 17/11/2026',3420,1240000000,62000000,18500000,1159500000,'MATCHED_100','READY_TO_PAY'),
  ('a0000000-0000-0000-0000-000000000002','STL-202611-W3-TBUOI','10000000-0000-0000-0000-000000000002','ACB • 190888999','11/11/2026 - 17/11/2026',1890,685000000,37675000,9200000,638125000,'MATCHED_100','READY_TO_PAY'),
  ('a0000000-0000-0000-0000-000000000003','STL-202611-W3-SAOVIET','10000000-0000-0000-0000-000000000003','BIDV • 3141000667788','11/11/2026 - 17/11/2026',1120,412000000,20600000,4500000,386900000,'DISCREPANCY','HOLD')
on conflict (id) do update set net_payout=excluded.net_payout,status=excluded.status;

-- FUTA demo routes and trips: distributed evenly from 2026-12-03 to 2026-12-31 (Vietnam time).
insert into public.routes (id, operator_id, departure_province, destination_province, estimated_duration_minutes, base_price,
  highway_note, coach_label, badge_text, is_hot, description, image_url, amenities, daily_trips_count)
values
  ('31000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','TP. Hồ Chí Minh','Phan Thiết (Bình Thuận)',165,180000,'Cao tốc Dầu Giây - Phan Thiết','Xe giường nằm 36 chỗ','Cao tốc thông suốt',false,'Tuyến FUTA kết nối TP. Hồ Chí Minh với trung tâm Phan Thiết.','https://images.unsplash.com/photo-1570125909232-eb263c188f7e','[{"icon":"wifi","label":"WiFi"},{"icon":"power","label":"Cổng sạc"}]'::jsonb,2),
  ('31000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','TP. Hồ Chí Minh','Nha Trang (Khánh Hòa)',435,320000,'Cao tốc Cam Lâm','Xe giường nằm 36 chỗ','Tuyến biển miền Trung',false,'Tuyến đêm từ TP. Hồ Chí Minh đến Nha Trang.','https://images.unsplash.com/photo-1541410965313-d53b3c16ef17','[{"icon":"wifi","label":"WiFi"},{"icon":"water_drop","label":"Nước suối"}]'::jsonb,2),
  ('31000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','TP. Hồ Chí Minh','Vũng Tàu (BR-VT)',120,160000,'Cao tốc Long Thành','Limousine 22 chỗ','Đi nhanh cuối tuần',false,'Nhiều khung giờ trong ngày, kết nối trung tâm TP. Hồ Chí Minh và Vũng Tàu.','https://images.unsplash.com/photo-1544620347-c4fd4a3d5957','[{"icon":"airline_seat_recline_extra","label":"Ghế ngả"},{"icon":"power","label":"Cổng sạc"}]'::jsonb,2),
  ('31000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001','Hà Nội','Sa Pa (Lào Cai)',330,350000,'Cao tốc Nội Bài - Lào Cai','Xe giường nằm 36 chỗ','Khám phá Tây Bắc',false,'Tuyến Hà Nội - Sa Pa với các chuyến sáng và tối.','https://images.unsplash.com/photo-1494515843206-f3117d3f3b57','[{"icon":"landscape","label":"Cửa sổ ngắm cảnh"},{"icon":"wifi","label":"WiFi"}]'::jsonb,2),
  ('31000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000001','Hà Nội','Đà Nẵng',840,450000,'Cao tốc Bắc - Nam','Xe giường nằm 45 chỗ','Xuyên Việt',false,'Hành trình đường dài Hà Nội - Đà Nẵng với xe giường nằm.','https://images.unsplash.com/photo-1530789253388-582c481c54b0','[{"icon":"wifi","label":"WiFi"},{"icon":"water_drop","label":"Nước suối"},{"icon":"power","label":"Cổng sạc"}]'::jsonb,2)
on conflict (id) do update set operator_id=excluded.operator_id,departure_province=excluded.departure_province,
  destination_province=excluded.destination_province,estimated_duration_minutes=excluded.estimated_duration_minutes,
  base_price=excluded.base_price,highway_note=excluded.highway_note,coach_label=excluded.coach_label,
  badge_text=excluded.badge_text,is_hot=excluded.is_hot,description=excluded.description,image_url=excluded.image_url,
  amenities=excluded.amenities,daily_trips_count=excluded.daily_trips_count;

insert into public.route_stops (id, route_id, location_id, stop_type, offset_minutes, station_name, address)
values
  ('41000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000006','20000000-0000-0000-0000-000000000008','PICKUP',0,'Bến xe Mỹ Đình','Lê Đức Thọ, Nam Từ Liêm'),
  ('41000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000006','20000000-0000-0000-0000-000000000010','DROPOFF',360,'Bến xe Khách Hà Giang','Đường 19/5, Phường Nguyễn Trãi'),
  ('41000000-0000-0000-0000-000000000003','31000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','PICKUP',0,'Bến xe Miền Đông mới','501 Hoàng Hữu Nam, TP. Thủ Đức'),
  ('41000000-0000-0000-0000-000000000004','31000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','DROPOFF',165,'Bến xe Bắc Phan Thiết','Nguyễn Đình Chiểu, Hàm Tiến'),
  ('41000000-0000-0000-0000-000000000005','31000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','PICKUP',0,'Bến xe Miền Đông mới','501 Hoàng Hữu Nam, TP. Thủ Đức'),
  ('41000000-0000-0000-0000-000000000006','31000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000006','DROPOFF',435,'Bến xe Phía Nam Nha Trang','Km6 Đường 23/10, Vĩnh Trung'),
  ('41000000-0000-0000-0000-000000000007','31000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','PICKUP',0,'Bến xe Miền Đông mới','501 Hoàng Hữu Nam, TP. Thủ Đức'),
  ('41000000-0000-0000-0000-000000000008','31000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000007','DROPOFF',120,'Bến xe Vũng Tàu','Nam Kỳ Khởi Nghĩa, Phường Thắng Tam'),
  ('41000000-0000-0000-0000-000000000009','31000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000008','PICKUP',0,'Bến xe Mỹ Đình','Lê Đức Thọ, Nam Từ Liêm'),
  ('41000000-0000-0000-0000-000000000010','31000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000009','DROPOFF',330,'Bến xe Trung tâm Sa Pa','Quốc lộ 4D, Sa Pa'),
  ('41000000-0000-0000-0000-000000000011','31000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000008','PICKUP',0,'Bến xe Mỹ Đình','Lê Đức Thọ, Nam Từ Liêm'),
  ('41000000-0000-0000-0000-000000000012','31000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000011','DROPOFF',840,'Bến xe Trung tâm Đà Nẵng','Tôn Đức Thắng, Liên Chiểu')
on conflict (id) do update set route_id=excluded.route_id,location_id=excluded.location_id,
  stop_type=excluded.stop_type,offset_minutes=excluded.offset_minutes,station_name=excluded.station_name,address=excluded.address;

insert into public.coaches (id, operator_id, license_plate, coach_type, seat_layout_json, status)
values
  ('51000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','51B-900.01','LIMOUSINE_22','{"decks":2,"rows_per_deck":11}'::jsonb,'ACTIVE'),
  ('51000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','51B-900.02','SLEEPER_36','{"decks":2,"rows":18}'::jsonb,'ACTIVE'),
  ('51000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','51B-900.03','SLEEPER_36','{"decks":2,"rows":18}'::jsonb,'ACTIVE'),
  ('51000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001','51B-900.04','LIMOUSINE_22','{"decks":2,"rows_per_deck":11}'::jsonb,'ACTIVE'),
  ('51000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000001','51B-900.05','SLEEPER_36','{"decks":2,"rows":18}'::jsonb,'ACTIVE'),
  ('51000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000001','51B-900.06','SEATER_45','{"decks":1,"rows":15}'::jsonb,'ACTIVE')
on conflict (id) do update set operator_id=excluded.operator_id,license_plate=excluded.license_plate,
  coach_type=excluded.coach_type,seat_layout_json=excluded.seat_layout_json,status=excluded.status;

with route_slots (route_id, coach_id, slot_hour, slot_minute, duration_minutes, weekday_price, weekend_price) as (
  values
    -- Tuyến 30000000-...-0001 (Sáng & Tối)
    ('30000000-0000-0000-0000-000000000001'::uuid,'50000000-0000-0000-0000-000000000001'::uuid, 7,  0, 390, 450000, 480000),
    ('30000000-0000-0000-0000-000000000001'::uuid,'50000000-0000-0000-0000-000000000001'::uuid, 21, 0, 390, 450000, 480000),
    -- Tuyến 30000000-...-0006: Hà Nội -> Hà Giang (Sáng & Tối)
    ('30000000-0000-0000-0000-000000000006'::uuid,'51000000-0000-0000-0000-000000000001'::uuid, 8,  0, 360, 300000, 320000),
    ('30000000-0000-0000-0000-000000000006'::uuid,'51000000-0000-0000-0000-000000000001'::uuid, 20, 0, 360, 300000, 320000),
    -- Tuyến 31000000-...-0001: TP.HCM -> Phan Thiết (Sáng & Chiều)
    ('31000000-0000-0000-0000-000000000001'::uuid,'51000000-0000-0000-0000-000000000002'::uuid, 7, 30, 165, 180000, 190000),
    ('31000000-0000-0000-0000-000000000001'::uuid,'51000000-0000-0000-0000-000000000002'::uuid, 15,30, 165, 180000, 190000),
    -- Tuyến 31000000-...-0002: TP.HCM -> Nha Trang (Tối & Đêm)
    ('31000000-0000-0000-0000-000000000002'::uuid,'51000000-0000-0000-0000-000000000003'::uuid, 18,30, 435, 320000, 340000),
    ('31000000-0000-0000-0000-000000000002'::uuid,'51000000-0000-0000-0000-000000000003'::uuid, 21, 0, 435, 320000, 340000),
    -- Tuyến 31000000-...-0003: TP.HCM -> Vũng Tàu (Sáng & Chiều)
    ('31000000-0000-0000-0000-000000000003'::uuid,'51000000-0000-0000-0000-000000000004'::uuid, 8,  0, 120, 160000, 170000),
    ('31000000-0000-0000-0000-000000000003'::uuid,'51000000-0000-0000-0000-000000000004'::uuid, 15, 0, 120, 160000, 170000),
    -- Tuyến 31000000-...-0004: Hà Nội -> Sa Pa (Sáng & Tối)
    ('31000000-0000-0000-0000-000000000004'::uuid,'51000000-0000-0000-0000-000000000005'::uuid, 7,  0, 330, 350000, 370000),
    ('31000000-0000-0000-0000-000000000004'::uuid,'51000000-0000-0000-0000-000000000005'::uuid, 21,30, 330, 350000, 370000),
    -- Tuyến 31000000-...-0005: Hà Nội -> Đà Nẵng (Sáng & Tối)
    ('31000000-0000-0000-0000-000000000005'::uuid,'51000000-0000-0000-0000-000000000006'::uuid, 8,  0, 840, 450000, 480000),
    ('31000000-0000-0000-0000-000000000005'::uuid,'51000000-0000-0000-0000-000000000006'::uuid, 19,30, 840, 450000, 480000)
),
date_range as (
  select gs::date as trip_date
  from generate_series('2026-12-03'::date, '2026-12-31'::date, '1 day'::interval) as gs
),
generated_schedule as (
  select
    row_number() over (order by d.trip_date, rs.route_id, rs.slot_hour, rs.slot_minute) as seq_num,
    rs.route_id,
    rs.coach_id,
    (d.trip_date + make_time(rs.slot_hour, rs.slot_minute, 0)) at time zone 'Asia/Ho_Chi_Minh' as departure_time,
    rs.duration_minutes,
    case
      when extract(isodow from d.trip_date) in (5, 6, 7) then rs.weekend_price
      else rs.weekday_price
    end as ticket_price
  from date_range d
  cross join route_slots rs
)
insert into public.trips (id, trip_code, route_id, coach_id, departure_time, arrival_time, ticket_price, status)
select
  ('61000000-0000-0000-0000-' || lpad(seq_num::text, 12, '0'))::uuid as id,
  'DEMO-FUTA-' || lpad(seq_num::text, 3, '0') as trip_code,
  route_id,
  coach_id,
  departure_time,
  departure_time + make_interval(mins => duration_minutes) as arrival_time,
  ticket_price,
  'SCHEDULED' as status
from generated_schedule
on conflict (id) do update set trip_code=excluded.trip_code,route_id=excluded.route_id,
  coach_id=excluded.coach_id,departure_time=excluded.departure_time,arrival_time=excluded.arrival_time,
  ticket_price=excluded.ticket_price,status=excluded.status;

-- ============================================================================
-- BỔ SUNG ĐỘI XE, CHUYẾN XE FUTA (17–20/12/2026) & RANDOM GHẾ ĐÃ ĐẶT
-- ============================================================================

-- 0. Dọn dữ liệu của lần chạy script này (nếu chạy lại để random lại ghế)
delete from public.bookings where id::text like '74000000-%';
delete from public.trips where id::text like '64000000-%';

-- 1. Bổ sung thêm 4 xe vào đội xe của FUTA (10000000-0000-0000-0000-000000000001)
insert into public.coaches (id, operator_id, license_plate, coach_type, seat_layout_json, status)
values
  ('51000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001', '51B-900.07', 'LIMOUSINE_22', '{"decks":2,"rows_per_deck":11}'::jsonb, 'ACTIVE'),
  ('51000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001', '51B-900.08', 'SLEEPER_36',   '{"decks":2,"rows":18}'::jsonb,          'ACTIVE'),
  ('51000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001', '51B-900.09', 'SEATER_45',    '{"decks":1,"rows":15}'::jsonb,          'ACTIVE'),
  ('51000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001', '51B-900.10', 'LIMOUSINE_22', '{"decks":2,"rows_per_deck":11}'::jsonb, 'ACTIVE')
on conflict (id) do update set
  operator_id = excluded.operator_id,
  license_plate = excluded.license_plate,
  coach_type = excluded.coach_type,
  seat_layout_json = excluded.seat_layout_json,
  status = excluded.status;

-- 2. Thêm 25 chuyến FUTA/ngày cho 4 ngày demo (17, 18, 19, 20/12/2026) trên cả 7 tuyến
with futa_extra_slots (route_id, coach_id, slot_hour, slot_minute, duration_minutes, weekday_price, weekend_price) as (
  values
    -- TP. Hồ Chí Minh -> Đà Lạt (thêm 6 chuyến/ngày, đủ 3 dòng xe & nhiều khung giờ)
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000007'::uuid,  8, 30, 390, 450000, 480000),
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000008'::uuid, 11,  0, 390, 340000, 360000),
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000009'::uuid, 13, 30, 390, 270000, 290000),
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000008'::uuid, 16,  0, 390, 340000, 360000),
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000010'::uuid, 22,  0, 390, 450000, 480000),
    ('30000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000008'::uuid, 23, 30, 390, 340000, 360000),

    -- TP. Hồ Chí Minh -> Vũng Tàu (thêm 5 chuyến/ngày)
    ('31000000-0000-0000-0000-000000000003'::uuid, '51000000-0000-0000-0000-000000000004'::uuid,  6, 30, 120, 160000, 170000),
    ('31000000-0000-0000-0000-000000000003'::uuid, '51000000-0000-0000-0000-000000000007'::uuid, 10,  0, 120, 160000, 170000),
    ('31000000-0000-0000-0000-000000000003'::uuid, '51000000-0000-0000-0000-000000000004'::uuid, 12, 30, 120, 160000, 170000),
    ('31000000-0000-0000-0000-000000000003'::uuid, '51000000-0000-0000-0000-000000000007'::uuid, 17, 30, 120, 160000, 170000),
    ('31000000-0000-0000-0000-000000000003'::uuid, '51000000-0000-0000-0000-000000000010'::uuid, 20,  0, 120, 160000, 170000),

    -- TP. Hồ Chí Minh -> Phan Thiết (thêm 4 chuyến/ngày)
    ('31000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000002'::uuid,  9, 30, 165, 180000, 190000),
    ('31000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000008'::uuid, 12,  0, 165, 180000, 190000),
    ('31000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000002'::uuid, 18,  0, 165, 180000, 190000),
    ('31000000-0000-0000-0000-000000000001'::uuid, '51000000-0000-0000-0000-000000000010'::uuid, 21,  0, 165, 220000, 240000),

    -- TP. Hồ Chí Minh -> Nha Trang (thêm 3 chuyến/ngày)
    ('31000000-0000-0000-0000-000000000002'::uuid, '51000000-0000-0000-0000-000000000003'::uuid,  8,  0, 435, 320000, 340000),
    ('31000000-0000-0000-0000-000000000002'::uuid, '51000000-0000-0000-0000-000000000007'::uuid, 20,  0, 435, 390000, 420000),
    ('31000000-0000-0000-0000-000000000002'::uuid, '51000000-0000-0000-0000-000000000003'::uuid, 22, 30, 435, 320000, 340000),

    -- Hà Nội -> Sa Pa (thêm 3 chuyến/ngày)
    ('31000000-0000-0000-0000-000000000004'::uuid, '51000000-0000-0000-0000-000000000005'::uuid,  9,  0, 330, 350000, 370000),
    ('31000000-0000-0000-0000-000000000004'::uuid, '51000000-0000-0000-0000-000000000005'::uuid, 13, 30, 330, 350000, 370000),
    ('31000000-0000-0000-0000-000000000004'::uuid, '51000000-0000-0000-0000-000000000010'::uuid, 22, 30, 330, 420000, 450000),

    -- Hà Nội -> Hà Giang (thêm 2 chuyến/ngày)
    ('30000000-0000-0000-0000-000000000006'::uuid, '51000000-0000-0000-0000-000000000001'::uuid, 13,  0, 360, 300000, 320000),
    ('30000000-0000-0000-0000-000000000006'::uuid, '51000000-0000-0000-0000-000000000001'::uuid, 21, 30, 360, 300000, 320000),

    -- Hà Nội -> Đà Nẵng (thêm 2 chuyến/ngày)
    ('31000000-0000-0000-0000-000000000005'::uuid, '51000000-0000-0000-0000-000000000009'::uuid, 14,  0, 840, 450000, 480000),
    ('31000000-0000-0000-0000-000000000005'::uuid, '51000000-0000-0000-0000-000000000006'::uuid, 21,  0, 840, 450000, 480000)
),
demo_dates as (
  select gs::date as trip_date
  from generate_series('2026-12-17'::date, '2026-12-20'::date, '1 day'::interval) as gs
),
generated_futa_trips as (
  select
    row_number() over (order by d.trip_date, fs.route_id, fs.slot_hour, fs.slot_minute) as seq_num,
    d.trip_date,
    fs.route_id,
    fs.coach_id,
    (d.trip_date + make_time(fs.slot_hour, fs.slot_minute, 0)) at time zone 'Asia/Ho_Chi_Minh' as departure_time,
    fs.duration_minutes,
    case
      when extract(isodow from d.trip_date) in (5, 6, 7) then fs.weekend_price
      else fs.weekday_price
    end as ticket_price
  from demo_dates d
  cross join futa_extra_slots fs
)
insert into public.trips (id, trip_code, route_id, coach_id, departure_time, arrival_time, ticket_price, status)
select
  ('64000000-0000-0000-0000-' || lpad(seq_num::text, 12, '0'))::uuid,
  'FUTA-DEC-' || lpad(seq_num::text, 3, '0'),
  route_id,
  coach_id,
  departure_time,
  departure_time + make_interval(mins => duration_minutes),
  ticket_price,
  case when seq_num in (1, 7) then 'BOARDING' else 'SCHEDULED' end
from generated_futa_trips
on conflict (id) do update set
  trip_code = excluded.trip_code,
  route_id = excluded.route_id,
  coach_id = excluded.coach_id,
  departure_time = excluded.departure_time,
  arrival_time = excluded.arrival_time,
  ticket_price = excluded.ticket_price,
  status = excluded.status;

-- 3. Random ghế đã đặt + tạo đơn PAID / PENDING / CHECKED_IN cho 100 chuyến FUTA mới
with target_trips as materialized (
  select
    t.id as trip_id,
    t.route_id,
    t.ticket_price,
    t.status as trip_status,
    c.coach_type,
    case c.coach_type
      when 'LIMOUSINE_22' then 6 + floor(random() * 12)::int
      when 'SLEEPER_36'   then 10 + floor(random() * 18)::int
      else                     5 + floor(random() * 9)::int
    end as booked_count
  from public.trips t
  join public.coaches c on c.id = t.coach_id
  where t.id::text like '64000000-%'
),
seat_pools as (
  select
    tt.trip_id,
    tt.route_id,
    tt.ticket_price,
    tt.trip_status,
    tt.booked_count,
    s.seat_code,
    row_number() over (partition by tt.trip_id order by random()) as rnd_rank
  from target_trips tt
  cross join lateral (
    select deck || lpad(num::text, 2, '0') as seat_code
    from unnest(
      case tt.coach_type
        when 'SEATER_45' then array['A']
        else array['A', 'B']
      end
    ) as deck
    cross join generate_series(
      1,
      case tt.coach_type
        when 'LIMOUSINE_22' then 11
        when 'SLEEPER_36'   then 18
        else 15
      end
    ) as num
  ) s
),
picked_seats as materialized (
  select
    trip_id,
    route_id,
    ticket_price,
    trip_status,
    seat_code,
    dense_rank() over (order by trip_id, ((rnd_rank - 1) / 2)) as booking_seq
  from seat_pools
  where rnd_rank <= booked_count
),
booking_headers as materialized (
  select
    ps.booking_seq,
    ('74000000-0000-0000-0000-' || lpad(ps.booking_seq::text, 12, '0'))::uuid as booking_id,
    'VVC-FUTA-' || lpad(ps.booking_seq::text, 5, '0') as booking_code,
    min(ps.trip_id::text)::uuid as trip_id,
    min(ps.route_id::text)::uuid as route_id,
    sum(ps.ticket_price) as total_amount,
    case
      when min(ps.trip_status) = 'BOARDING' and ps.booking_seq % 2 = 0 then 'CHECKED_IN'
      when ps.booking_seq % 7 = 0 then 'PENDING'
      else 'PAID'
    end as status,
    (array[
      'Nguyễn Văn Hùng','Trần Thị Mai','Lê Minh Khoa','Phạm Hoàng Yến',
      'Võ Thành Đạt','Đặng Thu Trang','Bùi Quang Vinh','Hoàng Ngọc Diệp',
      'Đỗ Hữu Phước','Ngô Kim Ngân','Dương Tấn Phát','Lý Thanh Trúc'
    ])[(1 + (ps.booking_seq % 12))::int] as customer_name,
    '09' || lpad(((30000000 + (ps.booking_seq * 8191) % 69999999))::text, 8, '0') as customer_phone,
    'futa.khach' || ps.booking_seq || '@demo-vivucoach.vn' as customer_email
  from picked_seats ps
  group by ps.booking_seq
),
inserted_bookings as (
  insert into public.bookings (
    id, booking_code, trip_id, customer_name, customer_phone, customer_email,
    pickup_stop_id, dropoff_stop_id, total_amount, status, qr_token, expired_at, created_at
  )
  select
    bh.booking_id,
    bh.booking_code,
    bh.trip_id,
    bh.customer_name,
    bh.customer_phone,
    bh.customer_email,
    pu.id,
    dr.id,
    bh.total_amount,
    bh.status,
    case when bh.status in ('PAID', 'CHECKED_IN') then 'QR-' || bh.booking_code || '-VERIFIED' else null end,
    case when bh.status = 'PENDING' then ('2026-12-18 23:59:00'::timestamp at time zone 'Asia/Ho_Chi_Minh') else null end,
    ('2026-12-16 08:30:00'::timestamp at time zone 'Asia/Ho_Chi_Minh') + make_interval(mins => ((bh.booking_seq * 2) % 720)::int)
  from booking_headers bh
  left join lateral (
    select id from public.route_stops
    where route_id = bh.route_id and stop_type = 'PICKUP'
    order by offset_minutes asc limit 1
  ) pu on true
  left join lateral (
    select id from public.route_stops
    where route_id = bh.route_id and stop_type = 'DROPOFF'
    order by offset_minutes desc limit 1
  ) dr on true
  returning id, booking_code, total_amount, status, created_at
),
inserted_seats as (
  insert into public.booking_seats (booking_id, trip_id, seat_code, price)
  select
    bh.booking_id,
    ps.trip_id,
    ps.seat_code,
    ps.ticket_price
  from picked_seats ps
  join booking_headers bh on bh.booking_seq = ps.booking_seq
  on conflict (trip_id, seat_code) do nothing
  returning id
)
insert into public.payments (booking_id, provider, transaction_id, amount, status, paid_at, created_at)
select
  ib.id,
  'CASH',
  case when ib.status in ('PAID', 'CHECKED_IN') then 'CASH-' || ib.booking_code else null end,
  ib.total_amount,
  case when ib.status in ('PAID', 'CHECKED_IN') then 'PAID' else 'PENDING' end,
  case when ib.status in ('PAID', 'CHECKED_IN') then ib.created_at + interval '4 minutes' else null end,
  ib.created_at
from inserted_bookings ib;