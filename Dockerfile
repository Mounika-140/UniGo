FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-17-alpine AS backend-build
WORKDIR /build
COPY backend/pom.xml ./
COPY backend/src ./src
COPY --from=frontend-build /frontend/dist/ ./src/main/resources/static/
COPY maven-settings.xml /tmp/maven-settings.xml
RUN mvn -s /tmp/maven-settings.xml -B -DskipTests package

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=backend-build /build/target/unigo-1.0.0.jar /app/app.jar
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod 755 /app/docker-entrypoint.sh && mkdir -p /app/data && chown -R 10001:10001 /app
USER 10001:10001
ENV SPRING_PROFILES_ACTIVE=postgres
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=55.0 -XX:+UseSerialGC -XX:ActiveProcessorCount=2"
ENV PORT=10000
EXPOSE 10000
ENTRYPOINT ["/bin/sh", "/app/docker-entrypoint.sh"]