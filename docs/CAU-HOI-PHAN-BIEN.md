# BỘ CÂU HỎI PHẢN BIỆN & GỢI Ý TRẢ LỜI

Tài liệu này tổng hợp các câu hỏi hội đồng thường hỏi cho đề tài dạng E-commerce + AI/RAG, kèm gợi ý trả lời bám sát đúng những gì đã triển khai trong đồ án. **Không nên học thuộc lòng** — hãy đọc hiểu logic rồi diễn đạt lại bằng lời của bạn, vì hội đồng sẽ hỏi xoáy tiếp nếu thấy câu trả lời "học vẹt".

---

## NHÓM 1 — TỔNG QUAN ĐỀ TÀI & LỰA CHỌN CÔNG NGHỆ

**1. Tại sao chọn MongoDB (NoSQL) thay vì MySQL/PostgreSQL (SQL)?**
> Dữ liệu phụ kiện xe máy có cấu trúc không đồng nhất — mỗi loại phụ kiện (gương, baga, đèn...) có bộ thông số kỹ thuật khác nhau, và mỗi sản phẩm tương thích với số lượng dòng xe không cố định. Với SQL, việc này đòi hỏi bảng thông số riêng hoặc nhiều cột NULL; với MongoDB, dùng `Map` cho specifications và mảng nhúng cho `compatible_bikes` linh hoạt hơn nhiều. Lý do quan trọng thứ hai: **MongoDB Atlas có Vector Search tích hợp sẵn**, cho phép lưu dữ liệu nghiệp vụ và vector embedding trong cùng 1 hệ CSDL, không cần thêm Vector DB riêng (Pinecone, Weaviate...) — giảm độ phức tạp hạ tầng.

**2. Nếu dữ liệu quan hệ chặt (đơn hàng, thanh toán) thì NoSQL có phù hợp không?**
> Đây đúng là điểm yếu của NoSQL. Đồ án xử lý bằng 2 cách: (1) Dùng **MongoDB Transaction** (`mongoose.startSession()`) cho thao tác cần tính nguyên tử như tạo đơn hàng — đảm bảo trừ tồn kho và tạo đơn hàng cùng thành công hoặc cùng thất bại, giống ACID của SQL. (2) Với `OrderItem`, thay vì tham chiếu (reference) tới Product, em **snapshot** dữ liệu (tên, giá, ảnh) ngay tại thời điểm mua — tránh việc phải join và tránh rủi ro dữ liệu đơn hàng cũ bị thay đổi.

**3. Vì sao dùng Next.js thay vì React thuần (Create React App/Vite)?**
> Next.js hỗ trợ Server-Side Rendering và tối ưu ảnh/font sẵn (`next/image`, `next/font`), quan trọng cho SEO của trang thương mại điện tử — CRA/Vite chỉ render phía client nên công cụ tìm kiếm khó index sản phẩm. Ngoài ra Next.js có App Router giúp tổ chức route rõ ràng, và hỗ trợ tốt việc deploy production qua Docker (`output: "standalone"`).

**4. Đề tài có gì mới so với các nền tảng bán phụ kiện xe máy đã có (Tiki, Shopee)?**
> Điểm khác biệt cốt lõi không phải là "bán hàng online" (đã bão hòa) mà là **AI tư vấn dựa trên RAG hiểu đúng ngữ cảnh dòng xe**. Các sàn lớn dùng tìm kiếm từ khóa/danh mục — khách phải tự biết tên phụ kiện cần tìm. Đề tài giải quyết bài toán khách hàng **không biết chính xác cần mua gì**, chỉ biết mô tả nhu cầu bằng ngôn ngữ tự nhiên, hệ thống sẽ tự suy luận và đề xuất đúng sản phẩm tương thích.

---

## NHÓM 2 — CƠ SỞ DỮ LIỆU

**5. Tại sao `compatible_bikes` là mảng nhúng (embedded) trong Product mà không tách bảng riêng?**
> Theo nguyên tắc thiết kế MongoDB "dữ liệu cùng đọc thì nên cùng lưu" (data that is accessed together should be stored together). `compatible_bikes` luôn được đọc CÙNG với sản phẩm (không có trường hợp nào cần truy vấn ngược "dòng xe này có tất cả các thuộc tính gì" độc lập với sản phẩm), và gần như không update tách rời. Nhúng giúp giảm 1 lần query so với chuẩn hóa (JOIN/`$lookup`), quan trọng vì đây là field được lọc/đọc nhiều nhất hệ thống.

**6. `specifications` dùng kiểu Map — tại sao không dùng Object/JSON thường?**
> Dùng `Map` cho phép Mongoose validate kiểu dữ liệu của value (ở đây ép `String`) trong khi vẫn linh hoạt về key — Object thường trong Mongoose Schema phải khai báo cứng từng field trước. Nếu dùng Object tự do kiểu `Mixed`, sẽ mất khả năng validate.

**7. Giải thích Text Index và Vector Search Index khác nhau thế nào, khi nào dùng cái nào?**
> Text Index dùng thuật toán so khớp từ trong từ điển (stemming, weighting) — phù hợp khi khách gõ đúng từ khóa liên quan tên sản phẩm. Vector Search dùng cosine similarity trên không gian embedding ngữ nghĩa — phù hợp khi khách mô tả nhu cầu bằng câu tự nhiên không chứa từ khóa trùng khớp (VD: "xe hay chở nặng cần gia cố gì" không có từ nào trùng với tên sản phẩm "Baga chịu lực"). Đề tài dùng Text Index làm tìm kiếm thường (thanh search), Vector Search làm lõi cho AI Chatbot.

**8. Tại sao field `embedding` có `select: false`?**
> Vector 1536 chiều nặng khoảng 6KB dạng JSON mỗi sản phẩm. Nếu để mặc định trả về, mọi API danh sách sản phẩm (`GET /products`) sẽ kéo theo dữ liệu thừa không cần thiết cho client, làm chậm response và tốn băng thông. `select: false` đảm bảo field này chỉ được truy xuất khi code chủ động gọi `.select("+embedding")`.

**9. Nếu dữ liệu sản phẩm lên tới hàng triệu bản ghi, hệ thống có còn chạy tốt không?**
> Về mặt CRUD thường, MongoDB scale ngang tốt bằng sharding. Về Vector Search, Atlas dùng thuật toán HNSW (Hierarchical Navigable Small World) cho phép tìm kiếm gần đúng (Approximate Nearest Neighbor) với độ phức tạp gần logarit thay vì so sánh tuyến tính toàn bộ — vẫn đảm bảo hiệu năng ở quy mô lớn, đây là lý do Atlas Vector Search được chọn thay vì tự cài thư viện vector search (VD: FAISS) trên 1 máy chủ.

---

## NHÓM 3 — AI CHATBOT / RAG ENGINE (nhóm câu hỏi khó nhất, chuẩn bị kỹ)

**10. RAG là gì, khác gì so với việc dùng thẳng ChatGPT?**
> RAG (Retrieval-Augmented Generation) là kỹ thuật kết hợp truy hồi dữ liệu (Retrieval) với mô hình sinh ngôn ngữ (Generation). Nếu dùng thẳng ChatGPT, mô hình chỉ trả lời dựa trên dữ liệu huấn luyện tĩnh — không biết cửa hàng có sản phẩm gì, giá bao nhiêu, còn hàng hay không. RAG giải quyết bằng cách: trước khi gọi LLM, hệ thống tự truy vấn dữ liệu thật (ở đây là Vector Search trên MongoDB) rồi "nhét" kết quả đó vào prompt làm ngữ cảnh — LLM chỉ đóng vai trò diễn đạt lại thông tin thật thành câu trả lời tự nhiên, không tự bịa.

**11. Vì sao chọn RAG mà không Fine-tune mô hình trên dữ liệu sản phẩm?**
> Ba lý do: (1) **Chi phí** — fine-tune tốn kém và cần dữ liệu huấn luyện lớn, RAG chỉ cần gọi API embedding. (2) **Cập nhật dữ liệu** — sản phẩm/giá/tồn kho thay đổi liên tục; với RAG chỉ cần re-embed sản phẩm thay đổi (`sync:embeddings`), còn fine-tune phải huấn luyện lại toàn bộ mô hình mỗi lần đổi dữ liệu — không khả thi cho dữ liệu thương mại điện tử biến động hàng ngày. (3) **Minh bạch nguồn** — RAG cho biết chính xác AI dựa vào sản phẩm nào để trả lời (lưu trong `referencedProducts`), fine-tune thì không truy vết được.

**12. Làm sao đảm bảo AI không bịa ra sản phẩm không tồn tại (hallucination)?**
> Ba lớp kiểm soát: (1) **Prompt-level** — System Prompt quy định rõ ràng "CHỈ được đề xuất sản phẩm có trong danh sách được cung cấp", và hướng dẫn AI thành thật báo "chưa có sản phẩm phù hợp" thay vì bịa khi context rỗng. (2) **Temperature thấp (0.4)** — giảm tính "sáng tạo" của mô hình, ưu tiên bám sát dữ liệu đưa vào. (3) **Data-level** — Context luôn được sinh ra TRỰC TIẾP từ kết quả Vector Search thật (`buildContextBlock`), không phải do AI tự nghĩ ra, nên về nguyên tắc AI không có "chỗ trống" để bịa nếu tuân thủ prompt.
>
> *(Nếu hội đồng hỏi tiếp "vậy có đảm bảo 100% không?")* → Không thể đảm bảo tuyệt đối 100% vì LLM về bản chất là mô hình xác suất, đây là hạn chế đã nêu ở Chương 5 — hướng cải tiến là thêm bước kiểm tra hậu kỳ (validate tên sản phẩm AI nhắc tới có khớp với danh sách đã gửi hay không) trước khi trả về client.

**13. Top-K trong Vector Search chọn K=5, tại sao là 5 mà không phải số khác?**
> Đây là sự đánh đổi giữa 2 yếu tố: K quá nhỏ (VD: 1-2) rủi ro bỏ sót sản phẩm phù hợp nếu vector không hoàn toàn khớp ý định khách hàng; K quá lớn (VD: 20) làm prompt dài, tăng chi phí gọi API và tăng khả năng AI bị nhiễu bởi sản phẩm ít liên quan. K=5 là giá trị thường được khuyến nghị trong các hệ thống RAG thực tế cho bài toán gợi ý sản phẩm — cân bằng giữa độ phủ và độ chính xác. Đây là tham số có thể tinh chỉnh qua thực nghiệm (A/B test) nếu triển khai thật.

**14. Đánh giá chất lượng RAG như thế nào? Làm sao biết AI tư vấn "đúng"?**
> Đồ án có 2 lớp: (1) **Định lượng tự động** — mỗi sản phẩm AI tham chiếu được lưu kèm `score` (độ tương đồng cosine similarity, 0-1) trong `Message.referencedProducts`, dùng để tính **Precision@K** nếu có bộ câu hỏi mẫu đã gán nhãn đúng/sai thủ công. (2) **Đánh giá thủ công (human evaluation)** — chuẩn bị một bộ 15-20 câu hỏi mẫu đa dạng dòng xe, cho AI trả lời, rồi tự chấm theo tiêu chí: sản phẩm gợi ý có đúng dòng xe không, giá có đúng không, có bịa đặt không.
> *(Đây là điểm đồ án còn hạn chế — nên chủ động thừa nhận trong phần trình bày, đừng để hội đồng "bắt bài" trước.)*

**15. Vector embedding hoạt động như thế nào, giải thích cơ chế toán học cơ bản?**
> Embedding là quá trình ánh xạ một đoạn văn bản thành một vector số thực nhiều chiều (ở đây 1536 chiều, dùng model `text-embedding-3-small` của OpenAI), sao cho các văn bản có ý nghĩa gần nhau thì vector nằm gần nhau trong không gian đó. Độ "gần" được đo bằng **cosine similarity** — tính cosin của góc giữa 2 vector, giá trị từ -1 đến 1, càng gần 1 nghĩa là càng tương đồng về ngữ nghĩa. Khi khách hỏi, câu hỏi cũng được embed thành vector, rồi hệ thống tìm các vector sản phẩm có cosine similarity cao nhất.

**16. Chi phí vận hành AI Chatbot có tốn kém không? Có tính toán chưa?**
> Có 2 loại chi phí: (1) Embedding sản phẩm — chỉ tính khi tạo/sửa sản phẩm (đã tối ưu bằng cách so sánh `embeddingSourceText`, bỏ qua nếu không đổi để tránh gọi API thừa). (2) Chat completion — tính theo mỗi câu hỏi khách hàng, dùng model rẻ (`gpt-4o-mini`) thay vì model lớn để cân bằng chi phí/chất lượng. Đây là điểm đồ án chưa đo đạc chi phí thực tế trên traffic lớn — có thể nêu là hướng đánh giá tiếp theo.

**17. Tại sao dùng OpenAI mà không dùng mô hình mã nguồn mở (Llama, v.v.) để tiết kiệm chi phí/tự chủ dữ liệu?**
> Về mặt kỹ thuật, RAG Engine không phụ thuộc cứng vào OpenAI — `embedding.service.ts` và `rag.service.ts` chỉ gọi 1 endpoint HTTP chuẩn, có thể thay bằng bất kỳ API tương thích nào (kể cả tự host Llama qua Ollama/vLLM). Chọn OpenAI cho đồ án vì: dễ tích hợp, chất lượng ổn định, không cần đầu tư GPU để tự host — phù hợp quy mô đồ án tốt nghiệp. Với hệ thống thật cần bảo mật dữ liệu cao (VD: ngân hàng), việc tự host mô hình mã nguồn mở là hướng nên cân nhắc.

**18. Streaming (SSE) hoạt động như thế nào, tại sao không đợi AI trả lời xong rồi gửi 1 lần?**
> Với UX, nếu đợi AI sinh xong toàn bộ câu trả lời (có thể mất 3-5 giây) rồi mới hiển thị, người dùng sẽ cảm thấy hệ thống "đứng hình". SSE (Server-Sent Events) cho phép server đẩy dữ liệu về client theo từng phần ngay khi có, tạo hiệu ứng "gõ chữ" giống ChatGPT — cải thiện cảm nhận về tốc độ dù tổng thời gian xử lý không đổi. Về kỹ thuật, đây là streaming 2 tầng: OpenAI stream token về Backend, Backend forward ngay lập tức về Frontend qua SSE của chính server mình.

---

## NHÓM 4 — BACKEND / KIẾN TRÚC / BẢO MẬT

**19. Vì sao dùng cả Access Token và Refresh Token, không dùng 1 token duy nhất?**
> Đánh đổi giữa bảo mật và trải nghiệm người dùng. Nếu dùng 1 token sống dài (VD: 7 ngày) để đỡ phải đăng nhập lại — rủi ro là nếu token bị đánh cắp, kẻ tấn công có quyền truy cập trong suốt 7 ngày. Nếu dùng token sống ngắn (15 phút) mà không có cơ chế refresh — người dùng phải đăng nhập lại liên tục, trải nghiệm tệ. Giải pháp 2 token: Access Token ngắn hạn cho mỗi request (rủi ro thấp nếu lộ), Refresh Token dài hạn lưu trong httpOnly cookie (JS không đọc được, chống XSS) dùng để "làm mới" Access Token mà không cần đăng nhập lại.

**20. Access Token lưu ở đâu phía Frontend, có an toàn không?**
> Access Token trả về trong response body, Frontend giữ trong bộ nhớ (React state/context), KHÔNG lưu localStorage — vì localStorage có thể bị đọc bởi mã JavaScript độc hại (tấn công XSS). Vì Access Token sống ngắn (15 phút) và không lưu persistent, rủi ro nếu bị lộ cũng giới hạn trong khung thời gian ngắn.

**21. Tại sao dùng MongoDB Transaction cho tạo đơn hàng? Nếu không dùng thì sao?**
> Nếu không dùng transaction: hệ thống trừ tồn kho từng sản phẩm một cách tuần tự; nếu sản phẩm thứ 3 trong giỏ hàng hết hàng giữa chừng, 2 sản phẩm đầu đã bị trừ tồn kho nhưng đơn hàng lại tạo thất bại — tồn kho "biến mất" không có đơn hàng tương ứng, rất khó truy vết và sửa sai. Transaction đảm bảo toàn bộ thao tác trừ tồn kho + tạo đơn hàng là 1 khối nguyên tử: hoặc tất cả cùng thành công, hoặc rollback về trạng thái ban đầu. Đồ án có unit test (`order.test.ts`) chứng minh cụ thể hành vi rollback này.

**22. Middleware xử lý lỗi tập trung có lợi ích gì so với try/catch từng chỗ?**
> Giảm lặp code, và đảm bảo format lỗi trả về client NHẤT QUÁN ở mọi endpoint (`{ success: false, message }`). Ngoài ra middleware này còn tự động "dịch" các lỗi kỹ thuật của Mongoose (VD: `ValidationError`, lỗi duplicate key 11000) thành message dễ hiểu, tránh lộ chi tiết implementation ra ngoài (bảo mật) và tránh lặp logic xử lý lỗi ở từng controller.

**23. Vì sao xóa sản phẩm/danh mục lại là "soft delete" (set isActive: false) thay vì xóa cứng?**
> Nếu xóa cứng, các đơn hàng cũ tham chiếu tới sản phẩm đó sẽ bị lỗi khi populate (dữ liệu mồ côi). Vì `OrderItem` đã snapshot tên/giá/ảnh nên đơn hàng vẫn hiển thị đúng dù sản phẩm gốc bị ẩn, nhưng nếu xóa cứng thì admin sẽ mất khả năng xem lại/khôi phục sản phẩm, và các thống kê lịch sử (top bán chạy theo thời gian) sẽ sai lệch.

**24. Zod validation khác gì so với validate trong Mongoose Schema, tại sao cần cả hai?**
> Mongoose Schema validate ở tầng dữ liệu (đảm bảo dữ liệu ghi vào DB đúng kiểu, đúng ràng buộc) — chạy SAU khi dữ liệu đã tới tận Model. Zod validate ở tầng API/middleware — chạy TRƯỚC khi vào Controller, chặn sớm các request sai định dạng (thiếu field, sai kiểu) để tránh lãng phí tài nguyên xử lý và trả lỗi rõ ràng, chi tiết hơn (chỉ đích danh field nào sai) ngay ở tầng vào.

---

## NHÓM 5 — FRONTEND

**25. Tại sao dùng React Query thay vì chỉ dùng useState + useEffect để gọi API?**
> `useState`/`useEffect` thủ công phải tự viết lại logic loading/error state, cache, và tránh gọi API trùng lặp cho mỗi component. React Query cung cấp sẵn cache tự động theo `queryKey`, tự động refetch khi cần, và hỗ trợ `placeholderData` giữ dữ liệu cũ hiển thị trong lúc tải dữ liệu mới (tránh giật giao diện khi đổi bộ lọc) — những thứ nếu tự viết tay sẽ tốn nhiều code và dễ có bug.

**26. Vì sao không dùng `EventSource` có sẵn của trình duyệt để nhận stream chat, mà tự viết parser?**
> `EventSource` (API chuẩn cho SSE) chỉ hỗ trợ phương thức GET và không cho phép gửi body/custom header linh hoạt. Trong khi đó, việc gửi câu hỏi của khách hàng cần POST kèm nội dung câu hỏi trong body. Vì vậy đồ án dùng `fetch` + `ReadableStream` để tự đọc và phân tích luồng dữ liệu SSE, vẫn tuân theo đúng format chuẩn `event: ...\ndata: ...` nhưng linh hoạt hơn về phương thức HTTP.

**27. Widget chat sao biết sản phẩm nào để hiển thị Card, AI trả về text thuần mà?**
> Backend tách 2 luồng dữ liệu riêng biệt qua 2 loại SSE event: event `products` (gửi 1 lần, chứa danh sách sản phẩm dạng JSON có cấu trúc, ngay khi Retrieval xong — TRƯỚC khi AI bắt đầu sinh text) và event `token` (từng mảnh text). Frontend nhận event `products` thì gắn thẳng vào state của tin nhắn đó để render Card, hoàn toàn độc lập với việc AI "viết" gì trong phần text — không cần parse ngược từ nội dung văn bản.

---

## NHÓM 6 — KIỂM THỬ & TRIỂN KHAI

**28. Tại sao dùng `mongodb-memory-server` thay vì mock (giả lập) MongoDB trong test?**
> Mock chỉ kiểm tra được "controller có gọi đúng hàm hay không", không phát hiện được lỗi thật ở tầng Schema, Validation, hay đặc biệt là **Transaction** (rollback tồn kho) — đây là phần logic quan trọng nhất cần test kỹ. `mongodb-memory-server` khởi động một MongoDB thật (dạng Replica Set để hỗ trợ Transaction) chạy tạm trong RAM, cho phép Integration Test chạy sát với môi trường thật nhất có thể mà không cần cài MongoDB lên máy CI/CD.

**29. Coverage của test hiện tại đã đủ chưa? Còn thiếu module nào?**
> Đã cover: Auth (đăng ký/đăng nhập/bảo vệ route), Product (phân quyền + lọc theo dòng xe/ngân sách), và đặc biệt là Order/Cart (transaction). Chưa cover: luồng RAG Engine thật (vì cần gọi OpenAI API thật, tốn phí và phụ thuộc mạng — nên chỉ unit test được phần logic thuần túy như `buildContextBlock`), và Category CRUD. Đây là điểm có thể mở rộng nếu làm sản phẩm thật.

**30. Docker Compose có mongo local, nhưng Vector Search cần Atlas — vậy demo AI thế nào khi bảo vệ nếu không có mạng?**
> Cần chuẩn bị trước: đảm bảo máy demo có kết nối Internet ổn định tới MongoDB Atlas và OpenAI API (đây là phụ thuộc ngoại vi không tránh được của kiến trúc RAG). Phương án dự phòng nếu mất mạng lúc demo: chuẩn bị sẵn video quay màn hình chatbot hoạt động, hoặc dùng `similarProductsContentBased()` (thuật toán content-based không cần AI) làm phương án fallback để vẫn demo được tính năng "gợi ý sản phẩm liên quan" dù không có Internet.

---

## NHÓM 7 — CÂU HỎI "BẪY" / SO SÁNH / MỞ RỘNG (chuẩn bị tinh thần, không có đáp án tuyệt đối)

**31. Nếu 1000 người dùng chat cùng lúc, hệ thống có chịu tải được không?**
> Thành thật trả lời: đồ án ở quy mô academic chưa thực hiện load test. Về mặt thiết kế, điểm nghẽn tiềm năng là số lượng request đồng thời tới OpenAI API (có giới hạn rate limit theo tài khoản) và số kết nối SSE mở đồng thời trên Node.js server (mỗi kết nối SSE giữ 1 connection lâu dài). Hướng cải thiện: dùng queue (VD: BullMQ) để xếp hàng request AI, và scale ngang Backend bằng nhiều instance đằng sau Load Balancer.

**32. Tại sao không dùng Elasticsearch/Algolia cho tìm kiếm, mà dùng Text Index của MongoDB?**
> Elasticsearch/Algolia mạnh hơn về tìm kiếm full-text phức tạp (fuzzy search, typo-tolerance), nhưng đồ án ưu tiên **giảm số lượng hệ thống phải vận hành** — dùng Text Index có sẵn trong MongoDB đủ đáp ứng nhu cầu tìm kiếm cơ bản, và vì AI Chatbot (Vector Search) mới là kênh tìm kiếm chính được nhấn mạnh, Text Index chỉ đóng vai trò dự phòng/fallback.

**33. So sánh ưu nhược điểm của cách tiếp cận RAG so với việc chỉ xây bộ lọc thông thường (không AI)?**
> Bộ lọc thông thường: nhanh, rẻ, dễ kiểm soát tuyệt đối kết quả, nhưng đòi hỏi khách hàng phải tự biết chính xác tiêu chí cần lọc (hãng xe, loại phụ kiện...). RAG: xử lý được câu hỏi mơ hồ, ngôn ngữ tự nhiên, mang lại trải nghiệm "tư vấn" thay vì "tự tra cứu", nhưng có chi phí vận hành, độ trễ cao hơn, và rủi ro (dù đã kiểm soát) về độ chính xác. Đồ án chọn kết hợp cả hai — bộ lọc cho khách biết rõ nhu cầu, AI cho khách còn phân vân — đây chính là điểm khác biệt cạnh tranh nêu ở Chương 1.

**34. Dữ liệu embedding của sản phẩm có bị lộ thông tin nhạy cảm không (bảo mật)?**
> Vector embedding về bản chất là biểu diễn số học của ngữ nghĩa văn bản, khó (nhưng về lý thuyết không phải không thể) suy ngược lại nguyên văn — đây là hướng nghiên cứu bảo mật AI gọi là "embedding inversion attack". Với dữ liệu sản phẩm công khai (không phải dữ liệu cá nhân khách hàng), rủi ro này thấp và chấp nhận được cho phạm vi đồ án. Nếu áp dụng cho dữ liệu nhạy cảm hơn (VD: embed cả lịch sử chat cá nhân), cần cân nhắc thêm.

**35. Nếu phải chọn 1 điểm cải tiến quan trọng nhất cho đề tài này, bạn chọn gì?**
> *(Câu này nên trả lời thật, thể hiện tư duy phản biện của chính bạn — gợi ý 1 vài hướng đã note trong README:)* Thêm bước re-ranking sau Vector Search (ưu tiên sản phẩm còn hàng/đang khuyến mãi), xây dựng bộ đánh giá RAG định lượng bài bản hơn (Precision@K trên tập câu hỏi chuẩn hóa), hoặc cá nhân hóa gợi ý dựa trên lịch sử mua hàng của khách thay vì chỉ dựa trên câu hỏi hiện tại.

---

## MẸO TRÌNH BÀY KHI BỊ HỎI CÂU KHÔNG BIẾT CHẮC

1. **Đừng đoán bừa.** Thành thật nói "Đây là điểm em chưa thực nghiệm/đánh giá đầy đủ trong phạm vi đồ án, nhưng theo em tìm hiểu thì hướng giải quyết có thể là..." — hội đồng đánh giá cao sự trung thực và tư duy hơn là một câu trả lời sai nhưng tự tin.
2. **Luôn nối lại về quyết định thiết kế đã làm.** Dù câu hỏi lạ, cố gắng liên hệ về những gì đã code thật (VD: chỉ ra đúng dòng code, đúng file) — chứng tỏ bạn hiểu sâu code của chính mình, không chỉ nhờ AI viết hộ.
3. **Phân biệt rõ "giới hạn của đồ án" và "giới hạn của em".** Khi bị hỏi về phần chưa làm (VD: chưa load test, chưa fine-tune...), nên nói đó là **phạm vi có chủ đích** (scope) của đồ án tốt nghiệp, không phải do không làm được — rồi nêu hướng mở rộng nếu có thời gian/nguồn lực.
