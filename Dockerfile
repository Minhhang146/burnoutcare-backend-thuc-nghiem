FROM eclipse-temurin:17-jdk-alpine

WORKDIR /app

# Copy mã nguồn, thư viện WEKA, mô hình và Frontend vào container
COPY Backend ./Backend
COPY lib ./lib
COPY model ./model
COPY Frontend ./Frontend

# Tạo thư mục build và biên dịch (trên Linux dùng dấu : thay cho dấu ;)
RUN mkdir -p build && \
    javac -encoding UTF-8 -cp "lib/*" -d build Backend/BurnoutServer.java

ENV HOST=0.0.0.0
ENV PORT=8000
EXPOSE 8000

CMD ["java", "-cp", "build:lib/*", "BurnoutServer"]