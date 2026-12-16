FROM eclipse-temurin:21-jdk AS build

WORKDIR /app

COPY pom.xml .

COPY mvnw .

COPY .mvn/ .mvn/

RUN chmod +x mvnw

RUN ./mvnw dependency:go-offline

COPY src/ src/

RUN ./mvnw clean package -DskipTests

FROM eclipse-temurin:21-jre AS runtime

COPY --from=build /app/target/supermarket-system-0.0.1-SNAPSHOT.jar /app/supermarket-system.jar

ENTRYPOINT ["java", "-jar", "/app/supermarket-system.jar"]