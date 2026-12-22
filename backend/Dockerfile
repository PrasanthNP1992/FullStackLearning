# =====================================================================
#  Recipe for the backend image (Spring Boot, Java 21).
#
#  It has TWO stages:
#    1. "build"  - a big box with Maven + full JDK that turns our code into a .jar
#    2. final    - a small box with only the Java runtime + that .jar
#  Only stage 2 becomes the image we ship, so Maven and the source code are left behind.
# =====================================================================

# ---------- Stage 1: build the .jar ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Trust extra certificates from certs/ (e.g. the antivirus certificate that inspects HTTPS on this PC).
# Without this, Maven cannot download libraries: "PKIX path building failed".
COPY certs/ /tmp/certs/
RUN for f in /tmp/certs/*.crt; do \
      [ -e "$f" ] && keytool -importcert -noprompt -cacerts -storepass changeit -alias "$(basename "$f")" -file "$f"; \
    done; true

# Copy pom.xml first and download libraries. Docker remembers (caches) this step,
# so later builds skip the download unless pom.xml itself changes.
COPY pom.xml .
RUN mvn -q dependency:go-offline

# Now copy the source code and build the jar (no tests in this project).
COPY src ./src
RUN mvn -q package -DskipTests

# ---------- Stage 2: the image that actually runs ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Take ONLY the finished jar from stage 1.
COPY --from=build /app/target/portal-backend-0.0.1-SNAPSHOT.jar app.jar

# Documentation: the app listens on port 8080 inside the container.
EXPOSE 8080

# The command that runs when the container starts.
ENTRYPOINT ["java", "-jar", "app.jar"]
