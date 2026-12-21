export const TOOLS_ORIGIN = 'https://trolytaichinh.vn';
export const CONTENT_DATE = '2026-11-04';
export const TOOL_CATEGORIES = ['Tất cả', 'Ngoại tệ', 'Vàng & bạc', 'Ngân hàng & thanh toán', 'Thị trường', 'Dữ liệu kinh tế'];

const TOOL_CATEGORY_EN = {
  'Tất cả': 'All',
  'Ngoại tệ': 'Foreign exchange',
  'Vàng & bạc': 'Gold & silver',
  'Ngân hàng & thanh toán': 'Banking & payments',
  'Thị trường': 'Markets',
  'Dữ liệu kinh tế': 'Economic data',
};

export function localizeToolCategory(category, lang = 'vi') {
  if (typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en')) {
    return TOOL_CATEGORY_EN[category] ?? category;
  }
  return category;
}

export const TOOL_CATALOG = [
  { id: 'currency-converter', category: 'Ngoại tệ', icon: 'exchange', title: 'Quy đổi tiền tệ',
    heading: 'Quy đổi tiền tệ trực tuyến', seoTitle: 'Quy đổi tiền tệ USD, EUR, JPY sang VND',
    description: 'Đổi số tiền giữa các đồng tiền với tỷ giá tham khảo. Có ngày cập nhật rõ ràng và không cần tài khoản.',
    steps: ['Nhập số tiền cần quy đổi, dùng dấu phẩy cho phần thập phân.', 'Chọn đồng tiền gốc và đồng tiền nhận; dùng nút đảo chiều nếu cần.', 'Đọc kết quả cùng ngày tỷ giá, hoặc sao chép để tham khảo.'],
    method: 'Số tiền quy đổi = số tiền gốc × tỷ giá. Chỉ làm tròn ở kết quả hiển thị theo đơn vị tiền tệ. Ví dụ minh họa: nếu 1 USD = 25.000 VND, thì 100 USD = 2.500.000 VND; đây không phải tỷ giá hiện hành.',
    limit: 'Tỷ giá tham khảo được cập nhật theo ngày. Tỷ giá mua/bán ngân hàng, phí chuyển đổi và số tiền thực nhận có thể khác. Công cụ không thực hiện giao dịch.',
    faqs: [['Có phải tỷ giá mua bán của ngân hàng không?', 'Không. Đây là tỷ giá tham khảo. Bạn cần kiểm tra bảng giá, phí và điều kiện của ngân hàng trước khi giao dịch.'], ['Vì sao ngày tỷ giá có thể khác hôm nay?', 'Dữ liệu có thể chưa cập nhật vào cuối tuần hoặc ngày lễ. Công cụ luôn ghi ngày của tỷ giá đang hiển thị.'], ['Số tiền nhập có được lưu không?', 'Số tiền chỉ được dùng để tính trên trang, không được lưu lại hoặc đưa vào đường dẫn.']],
    en: {
      title: 'Currency converter',
      heading: 'Online currency converter',
      seoTitle: 'Convert USD, EUR, JPY to VND online',
      description: 'Convert amounts between currencies using daily reference exchange rates, with clear update dates and no sign-in required.',
      steps: [
        'Enter the amount to convert, using a comma for decimal places.',
        'Select the source and target currencies; use the swap button if needed.',
        'Review the converted result alongside the rate date, or copy it for reference.',
      ],
      method: 'Converted amount = source amount × exchange rate. Rounding is applied only at final display according to each currency’s standard decimal digits. Illustrative example: if 1 USD = 25,000 VND, then 100 USD = 2,500,000 VND; this is not a live quote.',
      limit: 'Reference exchange rates are updated daily. Commercial bank buy/sell spreads, card conversion fees, and actual settled amounts may differ. This utility does not execute transfers or trades.',
      faqs: [
        ['Is this a commercial bank buy/sell rate?', 'No. These are informational reference rates. Always verify your bank’s live rate sheet, fees, and terms before transacting.'],
        ['Why might the rate date differ from today?', 'Reference feeds do not publish new fixings on weekends or market holidays. The tool always displays the exact observation date of the rate in use.'],
        ['Is the amount I enter stored anywhere?', 'No. Amounts are calculated locally in your browser and are never persisted or placed into the page URL.'],
      ],
    },
    related: ['exchange-rate-history', 'gold-price', 'bank-bin-lookup'] },
  { id: 'exchange-rate-history', category: 'Ngoại tệ', icon: 'chart', title: 'Tỷ giá lịch sử',
    heading: 'Tra cứu tỷ giá ngoại tệ lịch sử', seoTitle: 'Tỷ giá lịch sử USD/VND và biểu đồ theo ngày',
    description: 'Xem diễn biến tỷ giá tham khảo, chọn cặp tiền và khoảng ngày, đối chiếu bảng dữ liệu hoặc tải CSV.',
    hint: 'Biểu đồ chỉ hiển thị các mốc có dữ liệu; không thay ngày thiếu bằng tỷ giá hôm nay.',
    steps: ['Chọn cặp tiền muốn theo dõi.', 'Chọn khoảng 7 ngày, 30 ngày, 90 ngày hoặc một năm; có thể nhập ngày bắt đầu và kết thúc.', 'Xem biểu đồ, các mốc đầu/cuối kỳ và tải bảng CSV nếu cần.'],
    method: 'Chênh lệch được tính giữa mốc đầu và mốc cuối có dữ liệu trong khoảng chọn. Với khoảng dài trên 120 ngày, công cụ lấy mốc theo tuần để biểu đồ nhẹ hơn. Mỗi dòng vẫn giữ đúng ngày dữ liệu.',
    limit: 'Ngày yêu cầu và ngày dữ liệu có thể khác nhau do lịch phát hành. Khoảng không có dữ liệu sẽ được báo rõ. Tỷ giá lịch sử không phải giá khớp lệnh và không dự báo tỷ giá tương lai.',
    faqs: [['Vì sao biểu đồ không có đủ mọi ngày?', 'Dữ liệu có thể thiếu vào cuối tuần, ngày lễ hoặc thời kỳ chưa có đồng tiền đó. Công cụ không tạo thêm dữ liệu thay thế.'], ['Có thể xem một ngày riêng không?', 'Có. Chọn ngày bắt đầu và kết thúc cùng một ngày. Nếu không có mốc phù hợp, công cụ hiển thị trạng thái chưa có dữ liệu.'], ['CSV gồm những gì?', 'CSV gồm ngày dữ liệu, đồng tiền gốc, đồng tiền đích và tỷ giá tham khảo, thuộc đúng khoảng đã chọn.']],
    en: {
      title: 'Historical exchange rates',
      heading: 'Historical foreign exchange rate lookup',
      seoTitle: 'USD/VND historical exchange rates & daily chart',
      description: 'Explore reference exchange-rate trends over time, pick any currency pair and date range, inspect the data table, or download CSV.',
      hint: 'The chart plots only published observations and never fills missing days with today’s rate.',
      steps: [
        'Choose the currency pair you want to track.',
        'Pick a 7-day, 30-day, 90-day, or 1-year preset, or enter custom start and end dates.',
        'Inspect the chart, opening/closing observations, and download the CSV table if needed.',
      ],
      method: 'Period change is measured between the earliest and latest available observations inside your selected range. For ranges longer than 120 days, weekly observations are fetched to keep rendering lightweight while preserving exact source dates.',
      limit: 'Requested calendar dates and published observation dates can differ due to publication schedules. Empty ranges are reported explicitly. Historical reference rates are not executable quotes and do not predict future movements.',
      faqs: [
        ['Why are some calendar days missing from the chart?', 'Reference feeds omit weekends, market holidays, or periods before a currency existed. The tool never fabricates interpolated values.'],
        ['Can I look up a single specific day?', 'Yes. Set the start date and end date to the same day. If no observation was published on that date, the tool clearly reports that no data is available.'],
        ['What columns are included in the CSV download?', 'The CSV file includes the observation date, base currency, quote currency, and reference exchange rate strictly within your selected window.'],
      ],
    },
    related: ['currency-converter', 'gold-price', 'vietnam-inflation'] },
  { id: 'gold-price', category: 'Vàng & bạc', icon: 'coins', title: 'Giá vàng thế giới',
    heading: 'Giá vàng thế giới quy đổi sang VND', seoTitle: 'Giá vàng thế giới quy đổi VND theo gram, chỉ, lượng',
    description: 'Xem giá vàng giao ngay quốc tế và ước tính VND theo gram, chỉ, lượng. Không phải giá vàng SJC.',
    hint: 'Giá vàng quốc tế và tỷ giá USD/VND có thời điểm cập nhật riêng. Giá quy đổi không phải giá mua bán vàng trong nước.',
    steps: ['Xem giá vàng giao ngay USD cho một troy ounce.', 'Chọn đơn vị hoặc đối chiếu bảng từ 1 đến 10 chỉ.', 'Kiểm tra thời điểm của cả giá spot lẫn tỷ giá trước khi dùng kết quả.'],
    method: 'Một troy ounce = 31,1034768 gram; một chỉ = 3,75 gram; một lượng (cây) = 37,5 gram. VND/gram = USD/troy ounce × USD/VND ÷ 31,1034768. Nhân tiếp với khối lượng cần quy đổi; chỉ làm tròn ở kết quả cuối.',
    limit: 'Đây là giá vàng giao ngay quốc tế, không phải bảng giá SJC, PNJ hoặc DOJI. Ước tính chưa gồm premium, chênh lệch mua bán, phí, thuế hoặc giá bán lẻ. Không có biểu đồ lịch sử vàng trong công cụ này.',
    faqs: [['Giá này có phải giá vàng SJC không?', 'Không. Chênh lệch cung cầu, thương hiệu, gia công và chính sách giao dịch khiến giá vàng bán lẻ trong nước khác giá spot quốc tế quy đổi.'], ['Troy ounce có giống ounce thông thường không?', 'Không. Troy ounce dùng cho kim loại quý bằng 31,1034768 gram, khác ounce thông thường khoảng 28,35 gram.'], ['Vì sao giá vàng mới nhưng tỷ giá có ngày cũ hơn?', 'Giá vàng được cập nhật khoảng 30 giây một lần khi trang đang mở, còn tỷ giá tham khảo cập nhật theo ngày. Công cụ giữ hai thời điểm để bạn phân biệt.']],
    en: {
      title: 'World gold price',
      heading: 'International spot gold price converted to VND',
      seoTitle: 'World gold price in VND by gram, chi, and tael',
      description: 'Check international spot gold (XAU) in USD per troy ounce and estimate VND equivalents by gram, chi, and tael. Not domestic SJC retail pricing.',
      hint: 'International spot gold and the USD/VND reference rate update on separate schedules. Converted figures are not domestic retail buy/sell quotes.',
      steps: [
        'View the international spot gold price in USD per troy ounce.',
        'Select a weight unit or compare the reference table from 1 to 10 chi.',
        'Verify the timestamps of both the spot quote and the FX rate before relying on the estimate.',
      ],
      method: 'One troy ounce = 31.1034768 grams; one chi = 3.75 grams; one tael (luong) = 37.5 grams. VND per gram = USD per troy ounce × USD/VND ÷ 31.1034768, multiplied by the target weight and rounded only at final display.',
      limit: 'This reflects international spot gold, not SJC, PNJ, or DOJI domestic dealer sheets. Estimates exclude local premiums, bid-ask spreads, fabrication fees, and taxes. Historical gold charts are not included in this utility.',
      faqs: [
        ['Is this the domestic SJC gold price?', 'No. Local supply-demand dynamics, brand premiums, fabrication costs, and dealer policies cause domestic retail gold prices to differ from converted international spot quotes.'],
        ['Is a troy ounce the same as a regular avoirdupois ounce?', 'No. Precious metals are quoted in troy ounces of 31.1034768 grams, whereas a standard avoirdupois ounce is roughly 28.35 grams.'],
        ['Why is the gold quote recent while the exchange rate shows an earlier date?', 'Spot gold refreshes roughly every 30 seconds while the page is open, whereas the FX reference rate updates once per business day. Both timestamps are shown separately for clarity.'],
      ],
    },
    related: ['silver-price', 'currency-converter', 'crypto-prices'] },
  { id: 'silver-price', category: 'Vàng & bạc', icon: 'coins', title: 'Giá bạc thế giới',
    heading: 'Giá bạc thế giới tham khảo', seoTitle: 'Giá bạc thế giới quy đổi VND theo gram và lượng',
    description: 'Theo dõi bạc giao ngay quốc tế XAG bằng USD/troy ounce và ước tính VND theo gram, chỉ, lượng, kèm thời điểm cập nhật.',
    hint: 'Giá bạc nguyên liệu giao ngay quốc tế khác giá bạc trang sức và sản phẩm bán lẻ tại Việt Nam.',
    steps: ['Đọc giá bạc XAG bằng USD/troy ounce.', 'Chọn đơn vị khối lượng để xem ước tính quy đổi.', 'Đối chiếu tỷ giá và các giới hạn trước khi so sánh với sản phẩm bán lẻ.'],
    method: 'Bạc sử dụng đơn vị troy ounce bằng 31,1034768 gram. Một lượng bằng 37,5 gram. Lấy giá USD/oz nhân tỷ giá USD/VND, chia khối lượng một troy ounce rồi nhân khối lượng bạc cần xem.',
    limit: 'Công cụ không niêm yết giá mua/bán của cửa hàng bạc. Độ tinh khiết, tiền công, phí giao dịch và chênh lệch bán lẻ chưa được tính. Giá vàng XAU và giá bạc XAG là hai dữ liệu riêng.',
    faqs: [['Một lượng bạc bằng bao nhiêu gram?', 'Theo đơn vị quy đổi dùng ở đây, một lượng bằng 37,5 gram, tương đương 10 chỉ.'], ['Giá này áp dụng cho bạc trang sức không?', 'Không. Bạc trang sức còn phụ thuộc độ tinh khiết, gia công và chính sách từng cửa hàng. Đây chỉ là mức tham khảo từ bạc giao ngay.'], ['Công cụ có lịch sử giá bạc không?', 'Hiện công cụ chỉ hiển thị giá tham khảo tại thời điểm cập nhật, chưa hỗ trợ lịch sử giá bạc.']],
    en: {
      title: 'World silver price',
      heading: 'International spot silver reference price',
      seoTitle: 'World silver price in VND by gram, chi, and tael',
      description: 'Follow international spot silver (XAG) in USD per troy ounce and estimate VND equivalents by gram, chi, and tael with clear update timestamps.',
      hint: 'International raw spot silver differs from retail silver jewelry and bullion shop quotes in Vietnam.',
      steps: [
        'Read the spot silver (XAG) price in USD per troy ounce.',
        'Choose a weight unit to view the converted VND estimate.',
        'Check the FX rate timestamp and scope notes before comparing against retail products.',
      ],
      method: 'Silver is quoted per troy ounce of 31.1034768 grams, with one tael (luong) equal to 37.5 grams. The tool multiplies USD/oz by the USD/VND reference rate, divides by 31.1034768, and scales by the selected weight.',
      limit: 'This utility does not list retail shop buy/sell prices. Alloy purity, craftsmanship charges, transaction fees, and dealer spreads are excluded. Gold (XAU) and silver (XAG) are independent market feeds.',
      faqs: [
        ['How many grams are in one tael (luong) of silver?', 'In the traditional weight convention used here, one tael (luong) equals 37.5 grams, or 10 chi.'],
        ['Does this price apply to silver jewelry?', 'No. Retail silver jewelry depends on alloy fineness, workmanship fees, and individual store policies. This figure is strictly a raw spot silver benchmark.'],
        ['Does this tool include historical silver charts?', 'Currently the tool displays the latest spot reference quote at its update timestamp and does not provide historical silver charts.'],
      ],
    },
    related: ['gold-price', 'currency-converter', 'exchange-rate-history'] },
  { id: 'bank-bin-lookup', category: 'Ngân hàng & thanh toán', icon: 'bank', title: 'Tra cứu mã ngân hàng',
    heading: 'Tra cứu mã BIN ngân hàng', seoTitle: 'Tra cứu mã ngân hàng, mã BIN tại Việt Nam',
    description: 'Tìm tên ngân hàng, tên viết tắt, mã ngân hàng và BIN. Sao chép mã cần dùng, không cần đăng nhập.',
    hint: 'Đây là tra cứu mã ngân hàng; không tra cứu hoặc xác minh chủ tài khoản.',
    steps: ['Nhập tên ngân hàng, tên viết tắt, mã code hoặc sáu chữ số BIN.', 'Đọc tên pháp nhân và tên thường gọi để chọn đúng ngân hàng.', 'Sao chép BIN hoặc mã code phù hợp với hệ thống bạn đang sử dụng.'],
    method: 'BIN là mã định danh ngân hàng, còn mã ngân hàng là tên viết tắt trong danh sách. Bạn có thể tìm bằng tên hoặc mã và lọc các ngân hàng được ghi nhận hỗ trợ chuyển tiền. Bộ lọc không xác nhận một tài khoản cụ thể.',
    limit: 'Danh sách ngân hàng được cập nhật và số mục có thể thay đổi. Không nhập số tài khoản vào ô tìm kiếm này. Thông tin ngân hàng không chứng minh người nhận hoặc giao dịch đã được xác minh.',
    faqs: [['BIN và số tài khoản có giống nhau không?', 'Không. BIN dùng để nhận diện ngân hàng, còn số tài khoản xác định tài khoản tại ngân hàng đó.'], ['Danh sách có cố định số ngân hàng không?', 'Không. Số mục được tính theo danh sách hiện có tại thời điểm tải.'], ['Có thể tìm tên chủ tài khoản không?', 'Không. Công cụ chỉ tra cứu thông tin ngân hàng, không xác minh tên chủ tài khoản.']],
    en: {
      title: 'Bank code lookup',
      heading: 'Vietnam bank code & BIN lookup',
      seoTitle: 'Look up bank codes and 6-digit BINs in Vietnam',
      description: 'Search Vietnamese bank names, short names, bank codes, and 6-digit BINs. Copy the identifier you need with no sign-in required.',
      hint: 'This directory looks up institution codes only; it does not look up or verify individual account holders.',
      steps: [
        'Enter a bank name, short name, bank code, or 6-digit BIN.',
        'Compare the full legal name and common short name to confirm the right institution.',
        'Copy the BIN or bank code required by your payment or reconciliation workflow.',
      ],
      method: 'A BIN identifies the issuing/receiving institution, while the bank code is its standardized short identifier in the directory. You can search by name or code and filter institutions marked as supporting interbank transfers without verifying any individual account.',
      limit: 'Directory entries follow the upstream registry and the total count may change over time. Never enter personal account numbers into the search box. Institution metadata does not verify a recipient or confirm a transfer.',
      faqs: [
        ['Is a BIN the same as a bank account number?', 'No. A BIN identifies the banking institution, whereas an account number identifies a specific customer account held at that bank.'],
        ['Is the number of banks in the directory fixed?', 'No. The count reflects the active entries returned by the public directory at the time of loading.'],
        ['Can I look up an account holder’s name here?', 'No. This tool only looks up public institution identifiers and never queries or verifies personal bank accounts.'],
      ],
    },
    related: ['currency-converter', 'exchange-rate-history', 'gold-price'] },
  { id: 'bank-transfer-qr', category: 'Ngân hàng & thanh toán', icon: 'bank', title: 'QR chuyển khoản', enabled: false,
    heading: 'Tạo mã QR chuyển khoản', seoTitle: 'QR chuyển khoản — đang xác minh điều kiện cung cấp',
    description: 'Tiện ích QR hiện chưa mở. Trong thời gian chờ, bạn có thể tra cứu mã ngân hàng và sử dụng các công cụ khác.',
    steps: [], faqs: [],
    en: {
      title: 'Bank transfer QR',
      heading: 'Generate bank transfer QR code',
      seoTitle: 'Bank transfer QR — availability under verification',
      description: 'The standalone QR generator is not currently open. In the meantime, you can look up bank codes or use our other financial tools.',
      steps: [],
      faqs: [],
    },
    related: ['bank-bin-lookup', 'currency-converter'] },
  { id: 'crypto-prices', category: 'Thị trường', icon: 'chart', title: 'Giá Bitcoin & Ethereum',
    heading: 'Giá Bitcoin và Ethereum tham khảo', seoTitle: 'Giá Bitcoin, Ethereum bằng USD và quy đổi VND',
    description: 'Xem giá tham khảo BTC, ETH và quy đổi khối lượng sang USD, VND. Không phải giá giao dịch được đảm bảo.',
    hint: 'Giá crypto và tỷ giá USD/VND có thời điểm cập nhật riêng. Kết quả chưa gồm phí giao dịch.',
    steps: ['Chọn Bitcoin hoặc Ethereum.', 'Nhập khối lượng hoặc chọn 0,001 / 0,01 / 1 đơn vị.', 'Đọc giá USD, VND và thời điểm cập nhật.'],
    method: 'Giá trị USD = số đơn vị × giá USD của một BTC hoặc ETH. Giá trị VND ước tính nhân tiếp tỷ giá USD/VND. Đây là quy đổi tham khảo, không bao gồm phí sàn, phí mạng hoặc chênh lệch mua bán.',
    limit: 'Giá giữa các sàn và thời điểm thực hiện giao dịch có thể khác. Công cụ không đặt lệnh, không khuyến nghị mua bán và không hiển thị biến động 24 giờ được suy đoán từ một điểm giá.',
    faqs: [['Đây có phải giá giao dịch tại sàn không?', 'Không. Đây là giá tham khảo; mỗi sàn có thanh khoản, phí và chênh lệch riêng.'], ['Vì sao không có phần trăm tăng giảm 24 giờ?', 'Công cụ chưa có đủ mốc dữ liệu để tính biến động này và không tự tạo phần trăm tăng giảm.'], ['Tôi có thể mua Bitcoin trong trang này không?', 'Không. Trang chỉ cung cấp thông tin và phép quy đổi, không kết nối tài khoản hay thực hiện giao dịch.']],
    en: {
      title: 'Bitcoin & Ethereum prices',
      heading: 'Bitcoin and Ethereum reference prices',
      seoTitle: 'Bitcoin & Ethereum prices in USD with VND conversion',
      description: 'Check informational BTC and ETH spot quotes and convert unit quantities into USD and VND. Not a guaranteed execution price.',
      hint: 'Crypto spot quotes and the USD/VND reference rate update independently. Estimates exclude exchange and network fees.',
      steps: [
        'Select Bitcoin (BTC) or Ethereum (ETH).',
        'Enter a unit quantity or pick a 0,001 / 0,01 / 1 unit preset.',
        'Review the USD value, estimated VND equivalent, and update timestamps.',
      ],
      method: 'USD value = unit quantity × USD reference price per BTC or ETH. Estimated VND value multiplies that figure by the daily USD/VND reference rate. Trading fees, gas/network fees, and order-book slippage are excluded.',
      limit: 'Prices vary across exchanges and execution times. This utility never places orders, makes investment recommendations, or fabricates 24-hour percentage changes from a single price observation.',
      faqs: [
        ['Is this an executable exchange price?', 'No. It is an informational reference quote; individual exchanges have their own order-book liquidity, spreads, and fee schedules.'],
        ['Why is no 24-hour percentage change shown?', 'The underlying spot endpoint provides the current observation without a verified 24-hour prior point, so the tool avoids inventing a change percentage.'],
        ['Can I buy or sell cryptocurrency on this page?', 'No. This page provides read-only reference calculations and never connects to wallets, exchanges, or brokerage accounts.'],
      ],
    },
    related: ['crypto-fear-greed-index', 'currency-converter', 'gold-price'] },
  { id: 'crypto-fear-greed-index', category: 'Thị trường', icon: 'chart', title: 'Chỉ số Fear & Greed',
    heading: 'Chỉ số tâm lý Fear & Greed crypto', seoTitle: 'Chỉ số Fear & Greed crypto và lịch sử 30 ngày',
    description: 'Xem chỉ số tâm lý thị trường crypto, phân loại và 30 mốc gần nhất. Không phải tín hiệu mua bán hoặc chỉ số chứng khoán Việt Nam.',
    hint: 'Điểm càng thấp thể hiện tâm lý càng sợ hãi; điểm càng cao thể hiện tâm lý càng tham lam. Luôn xem ngày cập nhật của chỉ số.',
    steps: ['Đọc điểm 0–100 cùng ngày cập nhật và phân loại.', 'Xem diễn biến 30 ngày trong biểu đồ và bảng số liệu.', 'Đọc ý nghĩa và giới hạn của chỉ số trước khi sử dụng thông tin.'],
    method: 'Chỉ số tổng hợp các yếu tố tâm lý và thị trường, với trọng tâm là Bitcoin. Công cụ giữ nguyên điểm và phân loại trong dữ liệu, không tự tính lại hoặc biến chỉ số thành khuyến nghị đầu tư.',
    limit: 'Chỉ số phản ánh một cách tiếp cận đo tâm lý crypto, không đánh giá sức khỏe tài chính cá nhân, không đại diện thị trường chứng khoán Việt Nam và không đảm bảo hướng giá tiếp theo.',
    faqs: [['Điểm 0 và 100 có ý nghĩa gì?', 'Điểm thấp gần 0 thể hiện sợ hãi cực độ; điểm cao gần 100 thể hiện tham lam cực độ.'], ['Chỉ số có cập nhật theo từng giây không?', 'Không. Chỉ số được cập nhật theo ngày và luôn có thời điểm đi kèm.'], ['Điểm thấp có đồng nghĩa nên mua không?', 'Không. Một chỉ số tâm lý riêng lẻ không đủ để xác định quyết định tài chính phù hợp với bạn.']],
    en: {
      title: 'Fear & Greed index',
      heading: 'Crypto Fear & Greed sentiment index',
      seoTitle: 'Crypto Fear & Greed Index & 30-day history',
      description: 'View the crypto market sentiment score (0–100), classification, and the latest 30 daily observations. Not a trading signal or a Vietnam equity index.',
      hint: 'Lower scores indicate stronger market fear; higher scores indicate stronger greed. Always check the observation timestamp.',
      steps: [
        'Read the 0–100 score together with its classification and update timestamp.',
        'Inspect the 30-day trend across the chart and historical table.',
        'Review the methodology and limitations before interpreting the indicator.',
      ],
      method: 'The index aggregates market volatility, momentum, and sentiment signals with a primary focus on Bitcoin. This tool displays the exact upstream score and classification without re-weighting or turning it into investment advice.',
      limit: 'This indicator represents one model of global crypto sentiment; it does not measure personal financial health, does not represent Vietnamese stock markets, and never guarantees future price direction.',
      faqs: [
        ['What do scores near 0 and 100 mean?', 'Scores closer to 0 indicate Extreme Fear in market sentiment, whereas scores closer to 100 indicate Extreme Greed.'],
        ['Does the index update every second?', 'No. The sentiment index publishes once per day and always includes its publication timestamp.'],
        ['Does a low score mean it is time to buy?', 'No. A standalone sentiment gauge is never sufficient to determine an investment decision suitable for your risk profile.'],
      ],
    },
    related: ['crypto-prices', 'gold-price', 'vietnam-inflation'] },
  { id: 'vietnam-inflation', category: 'Dữ liệu kinh tế', icon: 'chart', title: 'Lạm phát Việt Nam',
    heading: 'Lạm phát Việt Nam theo năm', seoTitle: 'Lạm phát Việt Nam theo năm và ước tính sức mua theo CPI',
    description: 'Tra cứu lạm phát hằng năm và chỉ số CPI Việt Nam. Xem biểu đồ, năm dữ liệu và ước tính sức mua theo chỉ số CPI.',
    hint: 'Dữ liệu thống kê theo năm có độ trễ; đây không phải lạm phát hôm nay hoặc giá của một mặt hàng riêng.',
    steps: ['Chọn khoảng năm trong dữ liệu có sẵn.', 'Đọc tỷ lệ lạm phát theo năm và ngày cập nhật bộ dữ liệu.', 'Trong phần sức mua, chọn hai năm có CPI và nhập số tiền để xem giá trị tương đương theo chỉ số.'],
    method: 'Lạm phát phản ánh tỷ lệ thay đổi giá tiêu dùng theo năm. Giá trị tương đương theo CPI = số tiền gốc × CPI năm đích ÷ CPI năm gốc. Chỉ tính trên các năm có CPI dương, không nội suy năm thiếu.',
    limit: 'CPI đại diện giỏ hàng tổng hợp, không đo riêng giá nhà, vàng hay một mặt hàng. Dữ liệu có thể được điều chỉnh và công bố chậm. Kết quả chỉ hỗ trợ tham khảo và không bảo đảm mức giá giao dịch thực tế.',
    faqs: [['Đây có phải số liệu lạm phát hôm nay không?', 'Không. Các mốc là số liệu theo năm. Công cụ ghi năm mới nhất thực sự có dữ liệu.'], ['Vì sao không chọn được một số năm để tính sức mua?', 'CPI của những năm đó không có hoặc không đủ điều kiện. Công cụ chỉ dùng dữ liệu dương hợp lệ, không tự đoán giá trị.'], ['Số tiền tương đương có bảo đảm mua được cùng món hàng không?', 'Không. Kết quả là ước tính theo giỏ CPI tổng hợp; giá một mặt hàng và nhu cầu từng người có thể thay đổi khác.']],
    en: {
      title: 'Vietnam inflation',
      heading: 'Vietnam annual inflation & CPI',
      seoTitle: 'Vietnam annual inflation rate & CPI purchasing power calculator',
      description: 'Look up Vietnam’s annual consumer price inflation and CPI series. Explore the historical chart, publication dates, and CPI-based purchasing power estimates.',
      hint: 'Annual macroeconomic series publish with a lag; these figures do not represent today’s live price level or any single product.',
      steps: [
        'Select a start and end year from the published historical series.',
        'Review annual inflation percentages alongside the dataset update date.',
        'In the purchasing-power section, pick two years with valid CPI values and enter an amount to compare.',
      ],
      method: 'Annual inflation measures the year-over-year percentage change in consumer prices. CPI-equivalent value = base amount × target-year CPI ÷ base-year CPI, computed strictly on years with positive published CPI without interpolating missing years.',
      limit: 'CPI tracks an aggregate consumer basket rather than housing, gold, or a single good. Statistical releases can be revised and lag the current calendar year. Results are informational only and do not guarantee real-world prices.',
      faqs: [
        ['Does this show today’s live inflation rate?', 'No. Observations are annual statistical releases. The tool explicitly notes the most recent year with published data.'],
        ['Why are certain years unavailable in the purchasing-power calculator?', 'Only years with valid positive CPI observations in the World Bank / IMF dataset are selectable; missing years are never guessed.'],
        ['Does the equivalent amount guarantee buying the exact same item?', 'No. The calculation reflects the broad CPI basket; individual goods, services, and household spending patterns can diverge significantly.'],
      ],
    },
    related: ['currency-converter', 'exchange-rate-history', 'gold-price'] },
].map(tool => ({ enabled: true, ...tool, path: `/tools/${tool.id}/` }));

export const ACTIVE_TOOLS = TOOL_CATALOG.filter(t => t.enabled);
export const findTool = slug => TOOL_CATALOG.find(t => t.id === slug);

export function localizeTool(tool, lang = 'vi') {
  if (!tool) return null;
  const isEn = typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en');
  if (isEn && tool.en) {
    return {
      ...tool,
      ...tool.en,
      categoryLabel: localizeToolCategory(tool.category, 'en'),
    };
  }
  return {
    ...tool,
    categoryLabel: localizeToolCategory(tool.category, 'vi'),
  };
}
