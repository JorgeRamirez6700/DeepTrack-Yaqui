package com.deeptrack.config;

import com.zaxxer.hikari.HikariDataSource;
import javax.sql.DataSource;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.Locale;
import java.util.regex.Pattern;

@Configuration
@Profile("prod")
public class ProduccionConfig {
    // Exige base separada y TLS verificado.
    private static final Pattern URL = Pattern.compile(
        "jdbc:sqlserver://[a-zA-Z0-9.-]+:[0-9]{1,5};databaseName=([a-zA-Z0-9_]{1,128});encrypt=true;trustServerCertificate=false;?",
        Pattern.CASE_INSENSITIVE);

    static void validarUrl(String url) {
        var m=URL.matcher(url == null ? "" : url);
        if (!m.matches() || !m.group(1).toLowerCase(Locale.ROOT).startsWith("deeptrack_app")
                || m.group(1).equalsIgnoreCase("BD_Pozos_Yaqui"))
            throw new IllegalStateException("DB_URL debe apuntar a una base DeepTrack_App separada con TLS y certificado verificado");
    }

    static void validarProxy(Environment env) {
        if (!"native".equals(env.getProperty("server.forward-headers-strategy"))
                || !"127[.]0[.]0[.]1|::1|0:0:0:0:0:0:0:1".equals(env.getProperty("server.tomcat.remoteip.internal-proxies"))
                || !"X-Forwarded-Proto".equalsIgnoreCase(env.getProperty("server.tomcat.remoteip.protocol-header"))
                || !"X-Forwarded-For".equalsIgnoreCase(env.getProperty("server.tomcat.remoteip.remote-ip-header"))
                || !env.getProperty("server.tomcat.remoteip.trusted-proxies", "").isBlank())
            throw new IllegalStateException("Se requiere un proxy local confiable y cabeceras controladas");
    }

    @Bean(destroyMethod="close")
    DataSource dataSource(Environment env) {
        if (!env.getProperty("deeptrack.institucional.autorizado",Boolean.class,false)
                || env.acceptsProfiles(Profiles.of("dev"))
                || !"validate".equals(env.getProperty("spring.jpa.hibernate.ddl-auto"))
                || !"never".equals(env.getProperty("spring.sql.init.mode"))
                || env.getProperty("spring.jpa.generate-ddl",Boolean.class,false)
                || !"validate".equals(env.getProperty("spring.jpa.properties.hibernate.hbm2ddl.auto","validate"))
                || !"none".equals(env.getProperty("spring.jpa.properties.jakarta.persistence.schema-generation.database.action","none"))
                || !"127.0.0.1".equals(env.getProperty("server.address"))
                || !env.getProperty("server.servlet.session.cookie.secure",Boolean.class,false))
            throw new IllegalStateException("Perfil prod no autorizado o configuración de seguridad incompatible");
        validarProxy(env);
        String url=env.getRequiredProperty("spring.datasource.url");
        validarUrl(url);
        String usuario=env.getRequiredProperty("spring.datasource.username");
        String clave=env.getRequiredProperty("spring.datasource.password");
        if (usuario.isBlank() || usuario.equalsIgnoreCase("sa") || clave.isBlank())
            throw new IllegalStateException("Se requiere una cuenta de aplicación de privilegio mínimo");
        HikariDataSource ds=new HikariDataSource();
        ds.setDriverClassName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        ds.setJdbcUrl(url); ds.setUsername(usuario); ds.setPassword(clave);
        ds.setMaximumPoolSize(10); ds.setMinimumIdle(1);
        ds.setConnectionTimeout(5000); ds.setValidationTimeout(2000);
        ds.addDataSourceProperty("loginTimeout",5);
        ds.addDataSourceProperty("socketTimeout",15000);
        return ds;
    }

    @Bean ApplicationRunner comprobarPermisos(DataSource ds) {
        return args -> {
            JdbcTemplate jdbc=new JdbcTemplate(ds);
            jdbc.setQueryTimeout(5);
            // Comprueba permisos efectivos sin escribir datos.
            for (String objeto : new String[]{"dbo.sonda","dbo.lectura"}) {
                Integer vista=jdbc.queryForObject("select count(*) from sys.views where object_id=object_id(?)",Integer.class,objeto);
                if (!Integer.valueOf(1).equals(vista) || !permiso(jdbc,objeto,"SELECT"))
                    throw new IllegalStateException("Se requieren vistas de telemetría con acceso SELECT");
                for (String p : new String[]{"INSERT","UPDATE","DELETE","ALTER","CONTROL"})
                    if (permiso(jdbc,objeto,p)) throw new IllegalStateException("Permisos de telemetría excesivos");
            }
            if (Boolean.TRUE.equals(jdbc.queryForObject(
                "select cast(case when IS_SRVROLEMEMBER('sysadmin')=1 or IS_ROLEMEMBER('db_owner')=1 or IS_ROLEMEMBER('db_ddladmin')=1 then 1 else 0 end as bit)",Boolean.class)))
                throw new IllegalStateException("La cuenta de aplicación tiene roles administrativos");
        };
    }

    private static boolean permiso(JdbcTemplate jdbc,String objeto,String permiso) {
        Integer v=jdbc.queryForObject("select HAS_PERMS_BY_NAME(?, 'OBJECT', ?)",Integer.class,objeto,permiso);
        if(v==null)throw new IllegalStateException("No se pudieron comprobar los permisos efectivos");
        return v==1;
    }
}
